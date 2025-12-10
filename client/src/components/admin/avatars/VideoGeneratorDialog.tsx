import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Loader2,
  Video,
  FileText,
} from "lucide-react";
import type { UseMutationResult } from "@tanstack/react-query";

interface Avatar {
  id: number;
  name: string;
  status: string;
  isDefault: boolean;
}

interface Project {
  id: number;
  name: string;
  projectType: string;
  status: string;
  questionsCount: number;
}

interface Question {
  id: number;
  question: string;
  answer: string | null;
  status: string;
  isApproved: boolean;
  targetAudience: string;
}

interface VideoGeneratorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  avatarsData: Avatar[] | undefined;
  projectsForVideo: Project[] | undefined;
  questionsForProject: Question[] | undefined;
  questionsLoading: boolean;
  selectedProjectForVideo: number | null;
  setSelectedProjectForVideo: (id: number | null) => void;
  selectedQuestionsForVideo: number[];
  setSelectedQuestionsForVideo: (ids: number[]) => void;
  selectedAvatarForVideo: number | null;
  setSelectedAvatarForVideo: (id: number | null) => void;
  batchGenerateVideosMutation: UseMutationResult<any, any, { avatarId: number; questionIds: number[]; projectId?: number }, unknown>;
}

export default function VideoGeneratorDialog({
  open,
  onOpenChange,
  avatarsData,
  projectsForVideo,
  questionsForProject,
  questionsLoading,
  selectedProjectForVideo,
  setSelectedProjectForVideo,
  selectedQuestionsForVideo,
  setSelectedQuestionsForVideo,
  selectedAvatarForVideo,
  setSelectedAvatarForVideo,
  batchGenerateVideosMutation,
}: VideoGeneratorDialogProps) {
  const handleClose = () => {
    onOpenChange(false);
    setSelectedQuestionsForVideo([]);
    setSelectedProjectForVideo(null);
    setSelectedAvatarForVideo(null);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Video className="w-5 h-5" />
            Generate Q&A Videos
          </DialogTitle>
          <DialogDescription>
            Select a project and questions to generate avatar videos for your Q&A content
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Select Avatar</Label>
            <Select
              value={selectedAvatarForVideo?.toString() || ""}
              onValueChange={(value) => setSelectedAvatarForVideo(value ? parseInt(value) : null)}
            >
              <SelectTrigger data-testid="select-video-avatar">
                <SelectValue placeholder="Choose an avatar" />
              </SelectTrigger>
              <SelectContent>
                {avatarsData?.filter((a) => a.status === 'ready').map((avatar) => (
                  <SelectItem key={avatar.id} value={avatar.id.toString()}>
                    <div className="flex items-center gap-2">
                      {avatar.name}
                      {avatar.isDefault && <Badge variant="secondary" className="text-xs">Default</Badge>}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Select Project</Label>
            <Select
              value={selectedProjectForVideo?.toString() || ""}
              onValueChange={(value) => {
                setSelectedProjectForVideo(value ? parseInt(value) : null);
                setSelectedQuestionsForVideo([]);
              }}
            >
              <SelectTrigger data-testid="select-video-project">
                <SelectValue placeholder="Choose a project" />
              </SelectTrigger>
              <SelectContent>
                {projectsForVideo?.map((project) => (
                  <SelectItem key={project.id} value={project.id.toString()}>
                    <div className="flex items-center gap-2">
                      {project.name}
                      <Badge variant="outline" className="text-xs">{project.questionsCount} Q&A</Badge>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedProjectForVideo && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Select Questions</Label>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const approvedWithAnswers = questionsForProject?.filter((q) => q.isApproved && q.answer) || [];
                      setSelectedQuestionsForVideo(approvedWithAnswers.map((q) => q.id));
                    }}
                    data-testid="button-select-all"
                  >
                    Select All Approved
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedQuestionsForVideo([])}
                    data-testid="button-deselect-all"
                  >
                    Deselect All
                  </Button>
                </div>
              </div>
              
              {questionsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : questionsForProject && questionsForProject.length > 0 ? (
                <div className="border rounded-lg divide-y max-h-[300px] overflow-y-auto">
                  {questionsForProject.map((question) => (
                    <div
                      key={question.id}
                      className={`p-3 flex items-start gap-3 ${!question.answer ? 'opacity-50' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={selectedQuestionsForVideo.includes(question.id)}
                        disabled={!question.answer}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedQuestionsForVideo([...selectedQuestionsForVideo, question.id]);
                          } else {
                            setSelectedQuestionsForVideo(selectedQuestionsForVideo.filter(id => id !== question.id));
                          }
                        }}
                        className="mt-1"
                        data-testid={`checkbox-question-${question.id}`}
                      />
                      <div className="flex-1">
                        <p className="text-sm font-medium">{question.question}</p>
                        {question.answer ? (
                          <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{question.answer}</p>
                        ) : (
                          <p className="text-xs text-destructive mt-1">No answer available</p>
                        )}
                        <div className="flex items-center gap-2 mt-1">
                          <Badge 
                            variant={question.isApproved ? "default" : "secondary"} 
                            className="text-xs"
                          >
                            {question.isApproved ? "Approved" : "Pending"}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {question.targetAudience}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No questions found for this project</p>
                </div>
              )}
              
              {selectedQuestionsForVideo.length > 0 && (
                <p className="text-sm text-muted-foreground">
                  {selectedQuestionsForVideo.length} question{selectedQuestionsForVideo.length !== 1 ? 's' : ''} selected for video generation
                </p>
              )}
            </div>
          )}

          <div className="bg-muted/50 p-4 rounded-lg space-y-2">
            <h4 className="text-sm font-medium">Generation Information</h4>
            <div className="text-xs text-muted-foreground space-y-1">
              <p>Each selected question will generate one video with the avatar speaking the answer.</p>
              <p>Videos are processed in the background and may take several minutes to complete.</p>
              <p>You'll be notified when videos are ready for review.</p>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={handleClose}
          >
            Cancel
          </Button>
          <Button
            onClick={() => {
              if (selectedAvatarForVideo && selectedQuestionsForVideo.length > 0) {
                batchGenerateVideosMutation.mutate({
                  avatarId: selectedAvatarForVideo,
                  questionIds: selectedQuestionsForVideo,
                  projectId: selectedProjectForVideo || undefined
                });
              }
            }}
            disabled={!selectedAvatarForVideo || selectedQuestionsForVideo.length === 0 || batchGenerateVideosMutation.isPending}
            data-testid="button-generate-videos"
          >
            {batchGenerateVideosMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Video className="w-4 h-4 mr-2" />
                Generate {selectedQuestionsForVideo.length} Video{selectedQuestionsForVideo.length !== 1 ? 's' : ''}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
