import { useState, useEffect, useRef, useCallback } from 'react';
import { apiRequest } from '@/lib/queryClient';

interface StreamingSession {
  id: number;
  sessionToken: string;
  streamingUrl: string;
  accessToken: string;
  iceServers: Array<{
    urls: string[];
    username?: string;
    credential?: string;
  }>;
  status: string;
}

interface UseHeygenStreamingOptions {
  avatarId: number | undefined;
  projectId: number | undefined;
  onError?: (error: string) => void;
  onSpeakStart?: () => void;
  onSpeakEnd?: () => void;
}

interface UseHeygenStreamingReturn {
  videoRef: React.RefObject<HTMLVideoElement>;
  isConnected: boolean;
  isConnecting: boolean;
  isSpeaking: boolean;
  error: string | null;
  speak: (text: string) => Promise<void>;
  interrupt: () => Promise<void>;
  reconnect: () => Promise<void>;
}

export function useHeygenStreaming({
  avatarId,
  projectId,
  onError,
  onSpeakStart,
  onSpeakEnd,
}: UseHeygenStreamingOptions): UseHeygenStreamingReturn {
  const videoRef = useRef<HTMLVideoElement>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const sessionRef = useRef<StreamingSession | null>(null);

  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Create streaming session and establish WebRTC connection
  const connect = useCallback(async () => {
    if (!avatarId || isConnecting || isConnected) return;

    setIsConnecting(true);
    setError(null);

    try {
      // Create streaming session via our API
      const response = await apiRequest(`/api/avatars/${avatarId}/streaming`, {
        method: 'POST',
        body: JSON.stringify({ projectId }),
      });

      const session: StreamingSession = response;
      sessionRef.current = session;

      // Create RTCPeerConnection with HeyGen's ICE servers
      const pc = new RTCPeerConnection({
        iceServers: session.iceServers.map(server => ({
          urls: server.urls,
          username: server.username,
          credential: server.credential,
        })),
      });
      peerConnectionRef.current = pc;

      // Handle incoming media streams
      pc.ontrack = (event) => {
        if (videoRef.current && event.streams[0]) {
          videoRef.current.srcObject = event.streams[0];
        }
      };

      // Handle connection state changes
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') {
          setIsConnected(true);
          setIsConnecting(false);
        } else if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
          setIsConnected(false);
          setError('Connection lost');
        }
      };

      // Create offer and set local description
      const offer = await pc.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: true,
      });
      await pc.setLocalDescription(offer);

      // Wait for ICE gathering to complete before sending offer
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          // Proceed even if not all candidates gathered after 5s
          resolve();
        }, 5000);

        if (pc.iceGatheringState === 'complete') {
          clearTimeout(timeout);
          resolve();
        } else {
          pc.onicegatheringstatechange = () => {
            if (pc.iceGatheringState === 'complete') {
              clearTimeout(timeout);
              resolve();
            }
          };
        }
      });

      // Get the complete local description with ICE candidates
      const completeOffer = pc.localDescription;
      if (!completeOffer) {
        throw new Error('Failed to create complete offer');
      }

      // Send offer to HeyGen streaming endpoint
      const sdpResponse = await fetch(session.streamingUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.accessToken}`,
        },
        body: JSON.stringify({
          sdp: completeOffer.sdp,
          type: completeOffer.type,
        }),
      });

      if (!sdpResponse.ok) {
        throw new Error('Failed to establish WebRTC connection');
      }

      const answer = await sdpResponse.json();
      await pc.setRemoteDescription(new RTCSessionDescription(answer));

      setIsConnected(true);
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to connect to streaming';
      setError(errorMessage);
      onError?.(errorMessage);
    } finally {
      setIsConnecting(false);
    }
  }, [avatarId, projectId, isConnecting, isConnected, onError]);

  // Send text to make avatar speak
  const speak = useCallback(async (text: string) => {
    if (!sessionRef.current) {
      throw new Error('No active streaming session');
    }

    setIsSpeaking(true);
    onSpeakStart?.();

    try {
      await apiRequest(`/api/streaming/${sessionRef.current.sessionToken}/speak`, {
        method: 'POST',
        body: JSON.stringify({ text }),
      });

      // Estimate speaking duration (rough: 150 words per minute)
      const wordCount = text.split(/\s+/).length;
      const estimatedDurationMs = (wordCount / 150) * 60 * 1000;
      
      // Auto-reset speaking state after estimated duration
      setTimeout(() => {
        setIsSpeaking(false);
        onSpeakEnd?.();
      }, Math.min(estimatedDurationMs, 30000)); // Max 30 seconds
    } catch (err: any) {
      setIsSpeaking(false);
      throw err;
    }
  }, [onSpeakStart, onSpeakEnd]);

  // Interrupt current speech
  const interrupt = useCallback(async () => {
    if (!sessionRef.current) return;

    try {
      await apiRequest(`/api/streaming/${sessionRef.current.sessionToken}/interrupt`, {
        method: 'POST',
      });
      setIsSpeaking(false);
    } catch (err) {
      console.error('Failed to interrupt:', err);
    }
  }, []);

  // Reconnect after disconnection
  const reconnect = useCallback(async () => {
    // Close existing connection
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    if (sessionRef.current) {
      try {
        await apiRequest(`/api/streaming/${sessionRef.current.sessionToken}/close`, {
          method: 'POST',
        });
      } catch (err) {
        // Ignore close errors
      }
      sessionRef.current = null;
    }

    setIsConnected(false);
    setError(null);

    // Reconnect
    await connect();
  }, [connect]);

  // Connect on mount when avatarId is available
  useEffect(() => {
    if (avatarId && !isConnected && !isConnecting) {
      connect();
    }

    // Cleanup on unmount
    return () => {
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
        peerConnectionRef.current = null;
      }
      if (sessionRef.current) {
        // Fire and forget close request
        fetch(`/api/streaming/${sessionRef.current.sessionToken}/close`, {
          method: 'POST',
          credentials: 'include',
        }).catch(() => {});
        sessionRef.current = null;
      }
    };
  }, [avatarId, projectId, connect, isConnected, isConnecting]); // Reconnect when context changes

  return {
    videoRef,
    isConnected,
    isConnecting,
    isSpeaking,
    error,
    speak,
    interrupt,
    reconnect,
  };
}
