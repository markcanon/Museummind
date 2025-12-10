import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Lock, User } from "lucide-react";

export default function PublicLanding() {
  const [, navigate] = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const { toast } = useToast();

  // Fetch branding settings
  const { data: branding } = useQuery<{
    backgroundColor: string;
    buttonColor: string;
    cardColor: string;
    logoUrl: string | null;
    museum: {
      id: string;
      name: string;
      displayName: string;
      slug: string;
      subdomain: string | null;
    } | null;
  }>({
    queryKey: ["/api/branding"],
  });

  const loginMutation = useMutation({
    mutationFn: async (credentials: { username: string; password: string }) => {
      const response = await apiRequest("POST", "/api/auth/login", credentials);
      if (!response.ok) {
        throw new Error("Invalid credentials");
      }
      return response.json();
    },
    onSuccess: () => {
      // Clear all cached queries to ensure fresh data for new user
      queryClient.clear();
      // Redirect to Projects page after successful login
      navigate("/projects");
    },
    onError: () => {
      toast({
        title: "Login Failed",
        description: "Invalid username or password. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim() && password.trim()) {
      loginMutation.mutate({ username: username.trim(), password: password.trim() });
    }
  };

  const backgroundColor = branding?.backgroundColor || '#ffffff';
  const buttonColor = branding?.buttonColor || '#000000';
  const cardColor = branding?.cardColor || '#ffffff';
  const logoUrl = branding?.logoUrl;
  const museum = branding?.museum;

  return (
    <div 
      className="min-h-screen flex items-center justify-center p-4"
      style={{ backgroundColor }}
      data-testid="landing-container"
    >
      <div className="w-full max-w-md">
        {/* Logo */}
        {logoUrl && (
          <div className="text-center mb-8">
            <div className="flex justify-center">
              <img 
                src={logoUrl} 
                alt="Museum Logo"
                className="max-h-48 max-w-full object-contain"
                data-testid="img-logo"
              />
            </div>
          </div>
        )}

        {/* Login Form */}
        <Card className="shadow-xl" style={{ backgroundColor: cardColor }}>
          <CardHeader className="text-center space-y-2">
            <CardTitle className="text-2xl">
              {museum ? `${museum.displayName || museum.name} - Staff Login` : 'Staff Login'}
            </CardTitle>
            <CardDescription>
              {museum 
                ? `Enter your credentials to access ${museum.displayName || museum.name}`
                : 'Enter your credentials to access the workbench'
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="username">Username</Label>
                <div className="relative mt-1">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
                  <Input
                    id="username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter your username"
                    className="pl-10"
                    autoFocus
                    disabled={loginMutation.isPending}
                    data-testid="input-username"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="password">Password</Label>
                <div className="relative mt-1">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="pl-10"
                    disabled={loginMutation.isPending}
                    data-testid="input-password"
                  />
                </div>
              </div>

              <Button 
                type="submit" 
                className="w-full"
                style={{ backgroundColor: buttonColor }}
                disabled={!username.trim() || !password.trim() || loginMutation.isPending}
                data-testid="button-login"
              >
                {loginMutation.isPending ? "Signing In..." : "Login"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
