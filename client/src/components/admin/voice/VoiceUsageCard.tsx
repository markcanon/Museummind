import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

interface VoiceUsageData {
  characterCount: number;
  characterLimit: number;
  voiceLimit: number;
  tier: string;
}

interface VoiceUsageCardProps {
  voiceUsage: VoiceUsageData;
  cardColor?: string;
}

export default function VoiceUsageCard({ voiceUsage, cardColor }: VoiceUsageCardProps) {
  return (
    <Card style={{ backgroundColor: cardColor }}>
      <CardContent className="pt-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium">Characters Used</span>
          <span className="text-sm text-muted-foreground">
            {voiceUsage.characterCount.toLocaleString()} / {voiceUsage.characterLimit.toLocaleString()}
          </span>
        </div>
        <Progress 
          value={(voiceUsage.characterCount / voiceUsage.characterLimit) * 100} 
          className="h-2"
        />
        <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
          <span>Plan: {voiceUsage.tier}</span>
          <span>Voice limit: {voiceUsage.voiceLimit}</span>
        </div>
      </CardContent>
    </Card>
  );
}
