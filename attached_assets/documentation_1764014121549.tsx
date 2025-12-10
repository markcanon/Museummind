import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Search, Upload, Globe, Settings, BarChart, MessageSquare, FileQuestion, Lightbulb, Key, Database, Users } from "lucide-react";
import BrandedLayout from "@/components/BrandedLayout";

export default function Documentation() {
  return (
    <BrandedLayout>
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-border shadow-sm sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-primary">Complete User Guide</h1>
            <Link href="/">
              <Button variant="outline" size="sm" className="flex items-center gap-2" data-testid="button-back">
                <ArrowLeft className="w-4 h-4" />
                Back to Search
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-12">
        
        {/* Introduction */}
        <section>
          <h2 className="text-3xl font-bold mb-4">Welcome to the Pluggable RAG Workbench</h2>
          <p className="text-lg text-muted-foreground mb-4">
            This system helps you build intelligent question-answering applications powered by your own content. 
            Upload documents, crawl websites, and ask questions to get accurate answers based on your knowledge base.
          </p>
          <div className="bg-primary/10 border border-primary/20 rounded-lg p-4 mt-4">
            <p className="font-semibold mb-2">🔑 Admin Access Required</p>
            <p className="text-muted-foreground mb-2">
              Most features require admin login. Use this password when prompted:
            </p>
            <code className="bg-muted px-3 py-2 rounded font-mono text-lg">0K&x8z*m</code>
          </div>
        </section>

        {/* Table of Contents */}
        <section className="border-t pt-8">
          <h2 className="text-2xl font-bold mb-4">📋 What You'll Learn</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="border rounded-lg p-4">
              <h3 className="font-semibold mb-2">Getting Started</h3>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• First time setup</li>
                <li>• Logging into admin</li>
                <li>• Adding your first content</li>
              </ul>
            </div>
            <div className="border rounded-lg p-4">
              <h3 className="font-semibold mb-2">Core Features</h3>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Asking questions</li>
                <li>• Uploading documents</li>
                <li>• Crawling websites</li>
              </ul>
            </div>
            <div className="border rounded-lg p-4">
              <h3 className="font-semibold mb-2">Advanced Features</h3>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Testing & benchmarking</li>
                <li>• Auto-generated questions</li>
                <li>• Performance tuning</li>
              </ul>
            </div>
            <div className="border rounded-lg p-4">
              <h3 className="font-semibold mb-2">Management</h3>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• API key configuration</li>
                <li>• Multi-tenancy (artists)</li>
                <li>• Data export & backup</li>
                <li>• Troubleshooting</li>
              </ul>
            </div>
          </div>
        </section>

        {/* GETTING STARTED */}
        <section className="border-t pt-8">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <Lightbulb className="w-6 h-6 text-primary" />
            Getting Started: Your First 10 Minutes
          </h2>
          
          <div className="bg-muted/50 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-semibold mb-4">Step 1: Access the Admin Dashboard</h3>
            <ol className="space-y-3 text-muted-foreground">
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">1.1</span>
                <span>Look at the top navigation bar and click the <strong>"Admin"</strong> link</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">1.2</span>
                <span>If you're not logged in, you'll see a login screen</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">1.3</span>
                <span>Enter the password: <code className="bg-muted px-2 py-1 rounded">0K&x8z*m</code></span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">1.4</span>
                <span>Click <strong>"Login"</strong> - you'll see the admin dashboard with 7 tabs</span>
              </li>
            </ol>
          </div>

          <div className="bg-muted/50 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-semibold mb-4">Step 2: Add Your First OpenAI API Key</h3>
            <ol className="space-y-3 text-muted-foreground">
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">2.1</span>
                <span>In the admin dashboard, click the <strong>"Keys & Settings"</strong> tab</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">2.2</span>
                <span>Scroll to the "Provider Keys" section</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">2.3</span>
                <span>Click <strong>"Add Provider Key"</strong></span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">2.4</span>
                <span>Fill in the form:
                  <ul className="ml-6 mt-2 space-y-1 text-sm">
                    <li>• Provider: Select "OpenAI"</li>
                    <li>• Key Name: Type "api_key"</li>
                    <li>• Key Value: Paste your OpenAI API key (starts with sk-...)</li>
                  </ul>
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">2.5</span>
                <span>Click <strong>"Add Key"</strong></span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">2.6</span>
                <span>Your key will appear in the list (masked for security as "sk-...••••")</span>
              </li>
            </ol>
            <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-950 rounded border border-blue-200 dark:border-blue-800">
              <p className="text-sm"><strong>💡 Don't have an API key?</strong> Visit <a href="https://platform.openai.com/api-keys" target="_blank" className="text-primary underline">OpenAI's website</a> to create one.</p>
            </div>
          </div>

          <div className="bg-muted/50 rounded-lg p-6">
            <h3 className="text-xl font-semibold mb-4">Step 3: Upload Your First Document</h3>
            <ol className="space-y-3 text-muted-foreground">
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">3.1</span>
                <span>Click the <strong>"Upload"</strong> tab at the top of the admin dashboard</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">3.2</span>
                <span>You'll see a drag-and-drop area or click <strong>"Choose File"</strong></span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">3.3</span>
                <span>Select a PDF, Word document (.docx), or text file (.txt) - max 50MB</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">3.4</span>
                <span>Click <strong>"Upload"</strong></span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">3.5</span>
                <span>Wait for the green success message - the system is now:
                  <ul className="ml-6 mt-2 space-y-1 text-sm">
                    <li>• Extracting text from your document</li>
                    <li>• Breaking it into searchable chunks</li>
                    <li>• Creating AI embeddings for semantic search</li>
                    <li>• Generating 5 test questions automatically</li>
                  </ul>
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">3.6</span>
                <span>Go to the <strong>"Documents"</strong> tab to see your uploaded file</span>
              </li>
            </ol>
          </div>
        </section>

        {/* ASKING QUESTIONS */}
        <section className="border-t pt-8">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <Search className="w-6 h-6 text-primary" />
            How to Ask Questions & Get Answers
          </h2>

          <div className="bg-muted/50 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-semibold mb-4">Using Text Search</h3>
            <ol className="space-y-3 text-muted-foreground">
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">1</span>
                <span>Click <strong>"Search"</strong> in the top navigation (or click the logo to return home)</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">2</span>
                <span>Type your question in the search box (e.g., "What are the main topics covered?")</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">3</span>
                <span>Press <strong>Enter</strong> or click the search button</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">4</span>
                <span>Wait a few seconds while the AI:
                  <ul className="ml-6 mt-2 space-y-1 text-sm">
                    <li>• Searches your documents for relevant information</li>
                    <li>• Finds the most similar content chunks</li>
                    <li>• Generates a comprehensive answer</li>
                  </ul>
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">5</span>
                <span>Your question appears in a blue card, the answer in a green card</span>
              </li>
            </ol>
          </div>

          <div className="bg-muted/50 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-semibold mb-4">Using Voice Input</h3>
            <ol className="space-y-3 text-muted-foreground">
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">1</span>
                <span>Click the <strong>microphone icon</strong> next to the search box</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">2</span>
                <span>Your browser will ask for microphone permission - click <strong>"Allow"</strong></span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">3</span>
                <span>Speak your question clearly (the microphone icon will turn red while listening)</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">4</span>
                <span>Your speech is automatically converted to text in the search box</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">5</span>
                <span>Click search or press Enter to submit</span>
              </li>
            </ol>
          </div>

          <div className="bg-muted/50 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-semibold mb-4">Understanding Your Answer</h3>
            <ol className="space-y-3 text-muted-foreground">
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">1</span>
                <span><strong>Read the Answer:</strong> The green card shows the AI-generated response</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">2</span>
                <span><strong>Check Confidence:</strong> Look for the colored bar:
                  <ul className="ml-6 mt-2 space-y-1 text-sm">
                    <li>• Green = High confidence (similarity &gt; 80%)</li>
                    <li>• Yellow = Medium confidence (similarity 60-80%)</li>
                    <li>• Red = Low confidence (similarity &lt; 60%)</li>
                  </ul>
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">3</span>
                <span><strong>View Sources:</strong> Click <strong>"Show Sources"</strong> to expand and see:
                  <ul className="ml-6 mt-2 space-y-1 text-sm">
                    <li>• Which documents were used</li>
                    <li>• The exact text passages (chunks) referenced</li>
                    <li>• How similar each passage was to your question</li>
                  </ul>
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">4</span>
                <span><strong>Listen to Answer:</strong> Click the <strong>speaker icon</strong> to hear the answer read aloud</span>
              </li>
            </ol>
          </div>

          <div className="bg-muted/50 rounded-lg p-6">
            <h3 className="text-xl font-semibold mb-4">Tips for Better Results</h3>
            <ul className="space-y-2 text-muted-foreground">
              <li className="flex gap-3">
                <span className="text-primary">✓</span>
                <span><strong>Be Specific:</strong> "What are the three main benefits mentioned?" is better than "Tell me about benefits"</span>
              </li>
              <li className="flex gap-3">
                <span className="text-primary">✓</span>
                <span><strong>Use Keywords:</strong> Include important terms from your documents</span>
              </li>
              <li className="flex gap-3">
                <span className="text-primary">✓</span>
                <span><strong>Check Low Confidence:</strong> If you get a low confidence answer, try rephrasing your question</span>
              </li>
              <li className="flex gap-3">
                <span className="text-primary">✓</span>
                <span><strong>Add More Content:</strong> If you get "No relevant information found", you may need to upload more documents on that topic</span>
              </li>
            </ul>
          </div>
        </section>

        {/* DOCUMENT MANAGEMENT */}
        <section className="border-t pt-8">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <Upload className="w-6 h-6 text-primary" />
            Managing Documents
          </h2>

          <div className="bg-muted/50 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-semibold mb-4">Uploading Multiple Documents</h3>
            <ol className="space-y-3 text-muted-foreground">
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">1</span>
                <span>Go to <strong>Admin → Upload</strong> tab</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">2</span>
                <span>Upload your documents one at a time (or multiple times)</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">3</span>
                <span>Each upload shows a progress indicator</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">4</span>
                <span>Wait for the success message before uploading the next file</span>
              </li>
            </ol>
          </div>

          <div className="bg-muted/50 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-semibold mb-4">Viewing Your Documents</h3>
            <ol className="space-y-3 text-muted-foreground">
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">1</span>
                <span>Click the <strong>"Documents"</strong> tab in the admin dashboard</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">2</span>
                <span>You'll see a card for each document showing:
                  <ul className="ml-6 mt-2 space-y-1 text-sm">
                    <li>• File name</li>
                    <li>• Upload date and time</li>
                    <li>• Processing status (Processed ✓ or Processing...)</li>
                    <li>• Number of chunks created</li>
                    <li>• File size</li>
                  </ul>
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">3</span>
                <span>Click <strong>"Show Questions"</strong> on any document to see auto-generated test questions</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">4</span>
                <span>Click <strong>"Download Questions"</strong> to save them as a JSON file</span>
              </li>
            </ol>
          </div>

          <div className="bg-muted/50 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-semibold mb-4">Generating Test Questions</h3>
            <ol className="space-y-3 text-muted-foreground">
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">1</span>
                <span>In the Documents tab, find the document you want</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">2</span>
                <span>Click <strong>"Generate Questions"</strong></span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">3</span>
                <span>Wait 10-30 seconds while GPT-4o analyzes the document</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">4</span>
                <span>You'll see 5 contextually relevant questions appear</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">5</span>
                <span>These questions are perfect for testing how well your system answers queries about this content</span>
              </li>
            </ol>
          </div>

          <div className="bg-muted/50 rounded-lg p-6">
            <h3 className="text-xl font-semibold mb-4">Deleting Documents</h3>
            <ol className="space-y-3 text-muted-foreground">
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">1</span>
                <span>In the Documents tab, find the document to remove</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">2</span>
                <span>Click the <strong>"Delete"</strong> button (trash icon)</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">3</span>
                <span>Confirm the deletion</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">4</span>
                <span>The document, all its chunks, and embeddings are permanently removed</span>
              </li>
            </ol>
            <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-950 rounded border border-yellow-200 dark:border-yellow-800">
              <p className="text-sm"><strong>⚠️ Warning:</strong> Deleting a document cannot be undone. Export your data first if you want a backup.</p>
            </div>
          </div>
        </section>

        {/* WEB CRAWLER */}
        <section className="border-t pt-8">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <Globe className="w-6 h-6 text-primary" />
            Crawling Websites
          </h2>

          <div className="bg-muted/50 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-semibold mb-4">Crawling a Single Webpage</h3>
            <ol className="space-y-3 text-muted-foreground">
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">1</span>
                <span>Go to <strong>Admin → Crawler</strong> tab</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">2</span>
                <span>In the "Start URL" field, paste the full webpage address (e.g., https://example.com/article)</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">3</span>
                <span>Set "Max Pages" to <strong>1</strong></span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">4</span>
                <span>Click <strong>"Start Crawling"</strong></span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">5</span>
                <span>Wait for completion - you'll see:
                  <ul className="ml-6 mt-2 space-y-1 text-sm">
                    <li>• Page title</li>
                    <li>• Text content extracted</li>
                    <li>• Success message</li>
                  </ul>
                </span>
              </li>
            </ol>
          </div>

          <div className="bg-muted/50 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-semibold mb-4">Crawling Multiple Pages</h3>
            <ol className="space-y-3 text-muted-foreground">
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">1</span>
                <span>Enter the starting URL (e.g., https://example.com)</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">2</span>
                <span>Set "Max Pages" to your desired number (2-50)
                  <ul className="ml-6 mt-2 space-y-1 text-sm">
                    <li>• Start with 5-10 for testing</li>
                    <li>• Increase for larger sites</li>
                  </ul>
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">3</span>
                <span>Click <strong>"Start Crawling"</strong></span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">4</span>
                <span>The crawler will:
                  <ul className="ml-6 mt-2 space-y-1 text-sm">
                    <li>• Visit the starting page</li>
                    <li>• Find all links on that page</li>
                    <li>• Visit those linked pages (up to your max)</li>
                    <li>• Extract main content from each page</li>
                  </ul>
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">5</span>
                <span>This can take several minutes - don't close the page</span>
              </li>
            </ol>
          </div>

          <div className="bg-muted/50 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-semibold mb-4">Viewing Crawled Pages</h3>
            <ol className="space-y-3 text-muted-foreground">
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">1</span>
                <span>Scroll down in the Crawler tab to see "Crawled Pages"</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">2</span>
                <span>Each card shows:
                  <ul className="ml-6 mt-2 space-y-1 text-sm">
                    <li>• Page title</li>
                    <li>• Full URL</li>
                    <li>• When it was crawled</li>
                    <li>• Number of chunks created</li>
                  </ul>
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">3</span>
                <span>Click <strong>"Show Questions"</strong> to see auto-generated questions for that page</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">4</span>
                <span>Click the URL to visit the original webpage</span>
              </li>
            </ol>
          </div>

          <div className="bg-muted/50 rounded-lg p-6">
            <h3 className="text-xl font-semibold mb-4">What Gets Crawled?</h3>
            <ul className="space-y-2 text-muted-foreground">
              <li className="flex gap-3">
                <span className="text-green-600 dark:text-green-400">✓</span>
                <span><strong>Included:</strong> Main article text, headings, paragraphs, lists</span>
              </li>
              <li className="flex gap-3">
                <span className="text-red-600 dark:text-red-400">✗</span>
                <span><strong>Excluded:</strong> Navigation menus, footers, ads, sidebars, comments</span>
              </li>
              <li className="flex gap-3">
                <span className="text-red-600 dark:text-red-400">✗</span>
                <span><strong>Won't Work:</strong> Password-protected sites, sites that block bots, dynamic JavaScript content</span>
              </li>
            </ul>
          </div>
        </section>

        {/* SYSTEM SETTINGS */}
        <section className="border-t pt-8">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <Settings className="w-6 h-6 text-primary" />
            Configuring System Settings
          </h2>

          <div className="bg-muted/50 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-semibold mb-4">Understanding Chunk Settings</h3>
            <div className="space-y-4 text-muted-foreground">
              <p>Documents are broken into smaller pieces called "chunks" for better search results. Here's how to configure them:</p>
              
              <div className="ml-4 space-y-3">
                <div>
                  <strong className="text-foreground">Chunk Size (100-2000 tokens)</strong>
                  <p className="text-sm mt-1">How many words/tokens in each chunk (roughly 1 token = 0.75 words)</p>
                  <ul className="text-sm mt-2 space-y-1">
                    <li>• <strong>Small (200-300):</strong> More precise matching, but may miss context</li>
                    <li>• <strong>Medium (500):</strong> Balanced - recommended for most cases</li>
                    <li>• <strong>Large (1000-1500):</strong> More context, but less precise</li>
                  </ul>
                </div>

                <div>
                  <strong className="text-foreground">Chunk Overlap (0-500 tokens)</strong>
                  <p className="text-sm mt-1">How much text is repeated between chunks</p>
                  <ul className="text-sm mt-2 space-y-1">
                    <li>• <strong>No Overlap (0):</strong> Faster, but might split important context</li>
                    <li>• <strong>Small (50):</strong> Recommended for most cases</li>
                    <li>• <strong>Large (100-200):</strong> Better for documents where context spans multiple chunks</li>
                  </ul>
                </div>

                <div>
                  <strong className="text-foreground">Chunking Strategy</strong>
                  <ul className="text-sm mt-2 space-y-1">
                    <li>• <strong>Token-Based:</strong> Fast, splits at fixed token count - good for most documents</li>
                    <li>• <strong>LLM-Based:</strong> Smarter, uses GPT-4o-mini to find natural breaks - better for complex documents but slower and uses more API credits</li>
                  </ul>
                </div>

                <div>
                  <strong className="text-foreground">Retrieval Count (1-20)</strong>
                  <p className="text-sm mt-1">How many relevant chunks to use when answering</p>
                  <ul className="text-sm mt-2 space-y-1">
                    <li>• <strong>Low (3-5):</strong> Faster, more focused answers</li>
                    <li>• <strong>Medium (5-10):</strong> Recommended - good balance</li>
                    <li>• <strong>High (10-20):</strong> More comprehensive, but may include less relevant info</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-muted/50 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-semibold mb-4">Changing Settings</h3>
            <ol className="space-y-3 text-muted-foreground">
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">1</span>
                <span>Go to <strong>Admin → Keys & Settings</strong> tab</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">2</span>
                <span>Scroll to "System Settings" section</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">3</span>
                <span>You'll see current values for each setting</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">4</span>
                <span>Click <strong>"Edit"</strong> next to the setting you want to change</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">5</span>
                <span>Enter the new value (respect the min/max limits shown)</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">6</span>
                <span>Click <strong>"Save"</strong></span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">7</span>
                <span>New settings apply immediately to:
                  <ul className="ml-6 mt-2 space-y-1 text-sm">
                    <li>• New documents uploaded after this point</li>
                    <li>• New searches</li>
                  </ul>
                </span>
              </li>
            </ol>
          </div>

          <div className="bg-muted/50 rounded-lg p-6">
            <h3 className="text-xl font-semibold mb-4">Re-Processing Existing Documents</h3>
            <ol className="space-y-3 text-muted-foreground">
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">1</span>
                <span>After changing chunk settings, existing documents still use old settings</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">2</span>
                <span>To apply new settings to all documents, click <strong>"Re-process All Documents"</strong></span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">3</span>
                <span>This happens in the background - you can continue using the system</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">4</span>
                <span>Large document collections may take several minutes to re-process</span>
              </li>
            </ol>
          </div>
        </section>

        {/* TESTING */}
        <section className="border-t pt-8">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <FileQuestion className="w-6 h-6 text-primary" />
            Testing with Bulk Questions
          </h2>

          <div className="bg-muted/50 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-semibold mb-4">Creating a Test Question File</h3>
            <p className="text-muted-foreground mb-4">You can test multiple questions at once by uploading a file. Two formats are supported:</p>
            
            <div className="space-y-4">
              <div>
                <strong className="text-foreground">Option 1: Text File (.txt)</strong>
                <ol className="space-y-2 text-muted-foreground text-sm mt-2 ml-4">
                  <li className="flex gap-2"><span className="font-bold min-w-[1.5rem]">1.</span><span>Open Notepad, TextEdit, or any text editor</span></li>
                  <li className="flex gap-2"><span className="font-bold min-w-[1.5rem]">2.</span><span>Write one question per line</span></li>
                  <li className="flex gap-2"><span className="font-bold min-w-[1.5rem]">3.</span><span>Save as "questions.txt"</span></li>
                </ol>
                <div className="mt-2 p-3 bg-muted rounded font-mono text-sm">
                  What are the main features?<br/>
                  How does authentication work?<br/>
                  What are the system requirements?
                </div>
              </div>

              <div>
                <strong className="text-foreground">Option 2: JSON File (.json)</strong>
                <ol className="space-y-2 text-muted-foreground text-sm mt-2 ml-4">
                  <li className="flex gap-2"><span className="font-bold min-w-[1.5rem]">1.</span><span>Create a JSON array of questions</span></li>
                  <li className="flex gap-2"><span className="font-bold min-w-[1.5rem]">2.</span><span>Save as "questions.json"</span></li>
                </ol>
                <div className="mt-2 p-3 bg-muted rounded font-mono text-sm">
                  [<br/>
                  &nbsp;&nbsp;"What are the main features?",<br/>
                  &nbsp;&nbsp;"How does authentication work?",<br/>
                  &nbsp;&nbsp;"What are the system requirements?"<br/>
                  ]
                </div>
              </div>
            </div>
          </div>

          <div className="bg-muted/50 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-semibold mb-4">Running a Bulk Test</h3>
            <ol className="space-y-3 text-muted-foreground">
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">1</span>
                <span>Go to <strong>Admin → Benchmarks</strong> tab</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">2</span>
                <span>Scroll to "Bulk Question Testing" section</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">3</span>
                <span>(Optional) Enter a name for this test run (e.g., "Version 1 Test")</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">4</span>
                <span>Click <strong>"Choose File"</strong> and select your .txt or .json file</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">5</span>
                <span>Click <strong>"Upload & Process"</strong></span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">6</span>
                <span>Watch the progress:
                  <ul className="ml-6 mt-2 space-y-1 text-sm">
                    <li>• Each question is processed one at a time</li>
                    <li>• You'll see answers appear in real-time</li>
                    <li>• For 10 questions, expect 30-60 seconds</li>
                  </ul>
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">7</span>
                <span>When complete, the test run is automatically saved</span>
              </li>
            </ol>
          </div>

          <div className="bg-muted/50 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-semibold mb-4">Viewing Test Results</h3>
            <ol className="space-y-3 text-muted-foreground">
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">1</span>
                <span>Scroll to "Saved Test Runs" section</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">2</span>
                <span>Click on any test run name to expand it</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">3</span>
                <span>You'll see:
                  <ul className="ml-6 mt-2 space-y-1 text-sm">
                    <li>• Settings used (chunk size, overlap, strategy, retrieval count)</li>
                    <li>• All questions asked</li>
                    <li>• Answers generated</li>
                    <li>• Sources used for each answer</li>
                    <li>• Any errors that occurred</li>
                  </ul>
                </span>
              </li>
            </ol>
          </div>

          <div className="bg-muted/50 rounded-lg p-6">
            <h3 className="text-xl font-semibold mb-4">Comparing Different Settings</h3>
            <ol className="space-y-3 text-muted-foreground">
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">1</span>
                <span>Run a test with current settings (e.g., chunk size 500)</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">2</span>
                <span>Go to Keys & Settings and change chunk size (e.g., to 1000)</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">3</span>
                <span>Click "Re-process All Documents" and wait for completion</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">4</span>
                <span>Run the SAME test file again with the new settings</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">5</span>
                <span>Compare the two test runs side-by-side to see which settings produce better answers</span>
              </li>
            </ol>
          </div>
        </section>

        {/* API KEYS */}
        <section className="border-t pt-8">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <Key className="w-6 h-6 text-primary" />
            Managing API Keys
          </h2>

          <div className="bg-muted/50 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-semibold mb-4">Adding an API Key</h3>
            <ol className="space-y-3 text-muted-foreground">
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">1</span>
                <span>Go to <strong>Admin → Keys & Settings</strong></span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">2</span>
                <span>Scroll to "Provider Keys" section</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">3</span>
                <span>Click <strong>"Add Provider Key"</strong></span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">4</span>
                <span>Fill in the form:
                  <ul className="ml-6 mt-2 space-y-2 text-sm">
                    <li><strong>Provider:</strong> Select from dropdown (OpenAI, Claude, Gemini, Grok)</li>
                    <li><strong>Key Name:</strong> Usually "api_key" (check provider documentation)</li>
                    <li><strong>Key Value:</strong> Paste your actual API key</li>
                  </ul>
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">5</span>
                <span>Click <strong>"Add Key"</strong></span>
              </li>
            </ol>
          </div>

          <div className="bg-muted/50 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-semibold mb-4">Testing an API Key</h3>
            <ol className="space-y-3 text-muted-foreground">
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">1</span>
                <span>Find your key in the "Provider Keys" list</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">2</span>
                <span>Click the <strong>"Test"</strong> button</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">3</span>
                <span>Wait a few seconds</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">4</span>
                <span>You'll see either:
                  <ul className="ml-6 mt-2 space-y-1 text-sm">
                    <li>• <strong>Success:</strong> "Key is working correctly" (green)</li>
                    <li>• <strong>Error:</strong> "Invalid key" or other error message (red)</li>
                  </ul>
                </span>
              </li>
            </ol>
          </div>

          <div className="bg-muted/50 rounded-lg p-6">
            <h3 className="text-xl font-semibold mb-4">Security Notes</h3>
            <ul className="space-y-2 text-muted-foreground">
              <li className="flex gap-3">
                <span className="text-primary">✓</span>
                <span>API keys are masked in the interface (shown as "sk-...••••")</span>
              </li>
              <li className="flex gap-3">
                <span className="text-primary">✓</span>
                <span>Keys are stored securely in the database</span>
              </li>
              <li className="flex gap-3">
                <span className="text-primary">✓</span>
                <span>Only administrators can view or manage keys</span>
              </li>
              <li className="flex gap-3">
                <span className="text-destructive">⚠</span>
                <span>Never share your API keys publicly or commit them to code</span>
              </li>
            </ul>
          </div>
        </section>

        {/* MULTI-TENANCY / ARTISTS */}
        <section className="border-t pt-8">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <Users className="w-6 h-6 text-primary" />
            Multi-Tenancy: Managing Multiple Artists (Advanced)
          </h2>

          <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-semibold mb-3">What is Multi-Tenancy?</h3>
            <p className="text-muted-foreground mb-3">
              This system supports <strong>multi-tenancy</strong>, which means you can create separate, isolated knowledge bases for different users or projects (called "artists"). Each artist has:
            </p>
            <ul className="space-y-2 text-muted-foreground ml-4">
              <li className="flex gap-3">
                <span className="text-primary">•</span>
                <span>Their own documents and crawled pages</span>
              </li>
              <li className="flex gap-3">
                <span className="text-primary">•</span>
                <span>Their own API keys</span>
              </li>
              <li className="flex gap-3">
                <span className="text-primary">•</span>
                <span>Their own test runs and results</span>
              </li>
              <li className="flex gap-3">
                <span className="text-primary">•</span>
                <span>Complete data isolation (artists cannot see each other's data)</span>
              </li>
            </ul>
            <p className="text-muted-foreground mt-3">
              <strong>Current Status:</strong> You're currently using the "default" museum. The system is ready for multiple artists, but there's no UI yet for creating new ones.
            </p>
          </div>

          <div className="bg-yellow-50 dark:bg-yellow-950 border border-yellow-200 dark:border-yellow-800 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-semibold mb-3">⚠️ Advanced Feature: No UI Available</h3>
            <p className="text-muted-foreground mb-3">
              Creating new artists currently requires <strong>direct database access</strong> using SQL commands. This is an advanced technical operation.
            </p>
            <p className="text-muted-foreground">
              <strong>Who should do this:</strong> Database administrators or developers comfortable with SQL and database management.
            </p>
          </div>

          <div className="bg-muted/50 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-semibold mb-4">Understanding the Artist Database Structure</h3>
            <p className="text-muted-foreground mb-4">Each artist record contains:</p>
            <div className="space-y-3 text-sm">
              <div className="border-l-4 border-primary pl-4">
                <strong className="text-foreground">id</strong> (auto-generated UUID)
                <p className="text-muted-foreground">Unique identifier for the museum. The system generates this automatically.</p>
              </div>
              <div className="border-l-4 border-primary pl-4">
                <strong className="text-foreground">name</strong> (required, unique)
                <p className="text-muted-foreground">Internal username/identifier. Must be unique. Use lowercase, no spaces (e.g., "john_doe", "project_alpha").</p>
              </div>
              <div className="border-l-4 border-primary pl-4">
                <strong className="text-foreground">display_name</strong> (required)
                <p className="text-muted-foreground">Human-friendly name shown in the UI (e.g., "John Doe", "Project Alpha").</p>
              </div>
              <div className="border-l-4 border-primary pl-4">
                <strong className="text-foreground">description</strong> (optional)
                <p className="text-muted-foreground">Notes about this artist or project (e.g., "Marketing team knowledge base").</p>
              </div>
              <div className="border-l-4 border-primary pl-4">
                <strong className="text-foreground">password</strong> (required)
                <p className="text-muted-foreground">Plain text password for artist login. <strong className="text-destructive">Note: Currently stored as plain text - password hashing not yet implemented.</strong></p>
              </div>
              <div className="border-l-4 border-primary pl-4">
                <strong className="text-foreground">is_active</strong> (default: true)
                <p className="text-muted-foreground">Whether this artist can log in and use the system.</p>
              </div>
            </div>
          </div>

          <div className="bg-muted/50 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-semibold mb-4">How to Add a New Artist (SQL Method)</h3>
            <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-4">
              <p className="text-sm font-semibold mb-2">🚨 Security Warning</p>
              <p className="text-sm text-muted-foreground">
                Passwords are currently stored as <strong>plain text</strong> in the database. This is a known security limitation. 
                Do NOT use sensitive or reused passwords. Password hashing will be implemented in a future update.
              </p>
            </div>

            <p className="text-muted-foreground mb-4"><strong>Prerequisites:</strong></p>
            <ul className="text-sm text-muted-foreground space-y-1 mb-4 ml-4">
              <li>• Access to the Replit database console or a database management tool</li>
              <li>• Basic SQL knowledge</li>
              <li>• Admin/developer permissions</li>
            </ul>

            <p className="text-muted-foreground mb-3"><strong>Step-by-Step SQL Instructions:</strong></p>
            <ol className="space-y-4 text-muted-foreground">
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">1</span>
                <div className="flex-1">
                  <span className="block mb-2">Open your database console (Replit Database pane or external SQL client)</span>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">2</span>
                <div className="flex-1">
                  <span className="block mb-2">Run this SQL command to create a new museum:</span>
                  <div className="bg-muted p-3 rounded font-mono text-xs overflow-x-auto mt-2">
                    INSERT INTO artists (name, display_name, description, password, is_active)<br/>
                    VALUES (<br/>
                    &nbsp;&nbsp;'artist_username',&nbsp;&nbsp;-- Unique username (lowercase, no spaces)<br/>
                    &nbsp;&nbsp;'Display Name',&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;-- Human-friendly name<br/>
                    &nbsp;&nbsp;'Description of this artist or project',<br/>
                    &nbsp;&nbsp;'temporary_password',&nbsp;-- Plain text password (change after first login)<br/>
                    &nbsp;&nbsp;true&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;-- Active status<br/>
                    );
                  </div>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">3</span>
                <div className="flex-1">
                  <span className="block mb-2">Customize the values:</span>
                  <ul className="text-sm space-y-1 ml-4 mt-2">
                    <li>• Replace 'artist_username' with a unique identifier</li>
                    <li>• Replace 'Display Name' with the actual name</li>
                    <li>• Update the description (or use NULL if not needed)</li>
                    <li>• Set a temporary password</li>
                  </ul>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">4</span>
                <div className="flex-1">
                  <span className="block mb-2">Execute the SQL command</span>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">5</span>
                <div className="flex-1">
                  <span className="block mb-2">Verify the artist was created:</span>
                  <div className="bg-muted p-3 rounded font-mono text-xs overflow-x-auto mt-2">
                    SELECT id, name, display_name, is_active, created_at<br/>
                    FROM artists<br/>
                    ORDER BY created_at DESC;
                  </div>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">6</span>
                <div className="flex-1">
                  <span className="block mb-2">Copy the generated <code className="bg-muted px-2 py-1 rounded">id</code> (UUID) - you'll need this for the artist to log in</span>
                </div>
              </li>
            </ol>
          </div>

          <div className="bg-muted/50 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-semibold mb-4">Example: Creating a New Artist</h3>
            <p className="text-muted-foreground mb-3">Here's a complete example:</p>
            <div className="bg-muted p-4 rounded font-mono text-xs overflow-x-auto mb-4">
              INSERT INTO artists (name, display_name, description, password, is_active)<br/>
              VALUES (<br/>
              &nbsp;&nbsp;'marketing_team',<br/>
              &nbsp;&nbsp;'Marketing Team',<br/>
              &nbsp;&nbsp;'Knowledge base for marketing department',<br/>
              &nbsp;&nbsp;'MarketingTemp2024!',<br/>
              &nbsp;&nbsp;true<br/>
              );
            </div>
            <p className="text-muted-foreground text-sm">
              This creates an artist named "marketing_team" with display name "Marketing Team". 
              The password is "MarketingTemp2024!" (remember: stored as plain text currently).
            </p>
          </div>

          <div className="bg-muted/50 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-semibold mb-4">Viewing All Artists</h3>
            <p className="text-muted-foreground mb-3">To see all artists in the system:</p>
            <div className="bg-muted p-3 rounded font-mono text-xs overflow-x-auto">
              SELECT id, name, display_name, description, is_active, created_at<br/>
              FROM artists<br/>
              ORDER BY created_at;
            </div>
          </div>

          <div className="bg-muted/50 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-semibold mb-4">Deactivating an Artist</h3>
            <p className="text-muted-foreground mb-3">To disable an artist's access without deleting their data:</p>
            <div className="bg-muted p-3 rounded font-mono text-xs overflow-x-auto mb-3">
              UPDATE artists<br/>
              SET is_active = false<br/>
              WHERE name = 'artist_username';
            </div>
            <p className="text-muted-foreground text-sm">
              The artist won't be able to log in, but their data remains intact. Set <code className="bg-muted px-2 py-1 rounded">is_active = true</code> to re-enable.
            </p>
          </div>

          <div className="bg-muted/50 rounded-lg p-6">
            <h3 className="text-xl font-semibold mb-4">Important Notes</h3>
            <ul className="space-y-3 text-muted-foreground">
              <li className="flex gap-3">
                <span className="text-destructive font-bold min-w-[1.5rem]">⚠️</span>
                <span><strong>Current Limitation:</strong> There's no UI for artist login or switching. This is planned for a future release.</span>
              </li>
              <li className="flex gap-3">
                <span className="text-destructive font-bold min-w-[1.5rem]">⚠️</span>
                <span><strong>Password Security:</strong> Passwords are NOT hashed. Use temporary/non-sensitive passwords only.</span>
              </li>
              <li className="flex gap-3">
                <span className="text-destructive font-bold min-w-[1.5rem]">⚠️</span>
                <span><strong>Deleting Artists:</strong> Use extreme caution. Deleting an artist cascades to all their data (documents, pages, tests, etc.). Always export first!</span>
              </li>
              <li className="flex gap-3">
                <span className="text-primary font-bold min-w-[1.5rem]">ℹ️</span>
                <span><strong>Default Artist:</strong> The system includes a "default" artist (ID: <code className="bg-muted px-2 py-1 rounded text-xs">6d3e0ad2-e15d-4cc2-91ea-0567059f0152</code>) for existing data.</span>
              </li>
              <li className="flex gap-3">
                <span className="text-primary font-bold min-w-[1.5rem]">ℹ️</span>
                <span><strong>Data Isolation:</strong> Each artist's data is completely isolated. Artists cannot access each other's documents, API keys, or search history.</span>
              </li>
            </ul>
          </div>
        </section>

        {/* DATA MANAGEMENT */}
        <section className="border-t pt-8">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <Database className="w-6 h-6 text-primary" />
            Backing Up & Managing Data
          </h2>

          <div className="bg-muted/50 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-semibold mb-4">Exporting All Content</h3>
            <ol className="space-y-3 text-muted-foreground">
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">1</span>
                <span>Go to the Admin dashboard (any tab)</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">2</span>
                <span>Look at the top-right of the admin header</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">3</span>
                <span>Click the <strong>"Export All"</strong> button</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">4</span>
                <span>A JSON file downloads containing:
                  <ul className="ml-6 mt-2 space-y-1 text-sm">
                    <li>• All documents (filename, upload date, chunks, content)</li>
                    <li>• All crawled pages (URL, title, content, chunks)</li>
                    <li>• Metadata and timestamps</li>
                  </ul>
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">5</span>
                <span>Save this file as a backup</span>
              </li>
            </ol>
          </div>

          <div className="bg-muted/50 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-semibold mb-4">Exporting Test Results</h3>
            <ol className="space-y-3 text-muted-foreground">
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">1</span>
                <span>In the admin header, click <strong>"Export Tests"</strong></span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">2</span>
                <span>A JSON file downloads with all test run data:
                  <ul className="ml-6 mt-2 space-y-1 text-sm">
                    <li>• Questions asked</li>
                    <li>• Answers generated</li>
                    <li>• Sources used</li>
                    <li>• Chunk settings at time of test</li>
                    <li>• Timestamps</li>
                  </ul>
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">3</span>
                <span>Use for analysis, reporting, or archiving</span>
              </li>
            </ol>
          </div>

          <div className="bg-muted/50 rounded-lg p-6">
            <h3 className="text-xl font-semibold mb-4">Deleting All Content (Flush)</h3>
            <ol className="space-y-3 text-muted-foreground">
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">1</span>
                <span>⚠️ <strong>EXPORT FIRST</strong> - This action is permanent!</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">2</span>
                <span>In the admin header, click the <strong>"Flush All"</strong> button</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">3</span>
                <span>A confirmation dialog shows how many documents/pages will be deleted</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">4</span>
                <span>Type the word "FLUSH" exactly as shown</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">5</span>
                <span>Click <strong>"Confirm Flush"</strong></span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">6</span>
                <span>The system deletes:
                  <ul className="ml-6 mt-2 space-y-1 text-sm">
                    <li>• All documents and their chunks</li>
                    <li>• All crawled pages and their chunks</li>
                    <li>• All vector search embeddings</li>
                    <li>• All generated questions</li>
                  </ul>
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-primary min-w-[2rem]">7</span>
                <span>PRESERVED:
                  <ul className="ml-6 mt-2 space-y-1 text-sm">
                    <li>• Test runs and results</li>
                    <li>• API keys</li>
                    <li>• System settings</li>
                    <li>• Search history</li>
                  </ul>
                </span>
              </li>
            </ol>
            <div className="mt-4 p-3 bg-red-50 dark:bg-red-950 rounded border border-red-200 dark:border-red-800">
              <p className="text-sm"><strong>🚨 Critical Warning:</strong> Flushing content is PERMANENT and CANNOT BE UNDONE. Always export your data first!</p>
            </div>
          </div>
        </section>

        {/* TROUBLESHOOTING */}
        <section className="border-t pt-8">
          <h2 className="text-2xl font-bold mb-6">Common Issues & Solutions</h2>
          
          <div className="space-y-6">
            <div className="border-l-4 border-primary pl-4">
              <h3 className="font-semibold mb-2">Problem: "No relevant information found"</h3>
              <p className="text-sm text-muted-foreground mb-2">Your question didn't match any content in the knowledge base.</p>
              <p className="text-sm font-semibold mb-1">Solutions:</p>
              <ol className="text-sm text-muted-foreground space-y-1 ml-4">
                <li>1. Upload documents related to your question topic</li>
                <li>2. Try rephrasing your question with different keywords</li>
                <li>3. Make sure your documents are fully processed (check Documents tab)</li>
                <li>4. Increase retrieval count in System Settings (try 10-15)</li>
              </ol>
            </div>

            <div className="border-l-4 border-primary pl-4">
              <h3 className="font-semibold mb-2">Problem: Document upload fails</h3>
              <p className="text-sm text-muted-foreground mb-2">File won't upload or shows an error.</p>
              <p className="text-sm font-semibold mb-1">Solutions:</p>
              <ol className="text-sm text-muted-foreground space-y-1 ml-4">
                <li>1. Check file size - must be under 50MB</li>
                <li>2. Verify format: only PDF, DOCX, or TXT supported</li>
                <li>3. For PDFs: remove password protection</li>
                <li>4. For Word docs: save as .docx (not .doc)</li>
                <li>5. Try converting to plain text (.txt) if issues persist</li>
              </ol>
            </div>

            <div className="border-l-4 border-primary pl-4">
              <h3 className="font-semibold mb-2">Problem: Crawler not working</h3>
              <p className="text-sm text-muted-foreground mb-2">Website crawling fails or returns no content.</p>
              <p className="text-sm font-semibold mb-1">Solutions:</p>
              <ol className="text-sm text-muted-foreground space-y-1 ml-4">
                <li>1. Verify URL is correct and starts with https://</li>
                <li>2. Test URL in browser - make sure it loads</li>
                <li>3. Some sites block automated crawlers - this is normal</li>
                <li>4. Password-protected or login-required sites won't work</li>
                <li>5. Try reducing max pages to 1-5 for testing</li>
                <li>6. Wait longer - crawling can take 1-2 minutes per page</li>
              </ol>
            </div>

            <div className="border-l-4 border-primary pl-4">
              <h3 className="font-semibold mb-2">Problem: API key errors</h3>
              <p className="text-sm text-muted-foreground mb-2">"API key invalid" or "Failed to generate answer"</p>
              <p className="text-sm font-semibold mb-1">Solutions:</p>
              <ol className="text-sm text-muted-foreground space-y-1 ml-4">
                <li>1. Go to Keys & Settings and click "Test" on your API key</li>
                <li>2. Verify key is copied correctly (no extra spaces)</li>
                <li>3. Check your OpenAI account has available credits</li>
                <li>4. Make sure key isn't revoked or expired</li>
                <li>5. Delete and re-add the key if test fails</li>
              </ol>
            </div>

            <div className="border-l-4 border-primary pl-4">
              <h3 className="font-semibold mb-2">Problem: Low confidence scores</h3>
              <p className="text-sm text-muted-foreground mb-2">Answers consistently show low confidence.</p>
              <p className="text-sm font-semibold mb-1">Solutions:</p>
              <ol className="text-sm text-muted-foreground space-y-1 ml-4">
                <li>1. Your documents may not directly address the questions</li>
                <li>2. Try different chunk size (test 300, 500, 1000)</li>
                <li>3. Switch to LLM-based chunking for complex documents</li>
                <li>4. Add more relevant documents to improve matches</li>
                <li>5. Use test runs to compare different settings</li>
              </ol>
            </div>

            <div className="border-l-4 border-primary pl-4">
              <h3 className="font-semibold mb-2">Problem: Voice input not working</h3>
              <p className="text-sm text-muted-foreground mb-2">Microphone button doesn't activate or doesn't hear you.</p>
              <p className="text-sm font-semibold mb-1">Solutions:</p>
              <ol className="text-sm text-muted-foreground space-y-1 ml-4">
                <li>1. Grant microphone permission when browser asks</li>
                <li>2. Check browser settings → Privacy → Microphone permissions</li>
                <li>3. Try a different browser (Chrome works best)</li>
                <li>4. Test your microphone in other apps first</li>
                <li>5. Use HTTPS - voice input requires secure connection</li>
              </ol>
            </div>

            <div className="border-l-4 border-primary pl-4">
              <h3 className="font-semibold mb-2">Problem: Slow performance</h3>
              <p className="text-sm text-muted-foreground mb-2">Searches or uploads take a very long time.</p>
              <p className="text-sm font-semibold mb-1">Solutions:</p>
              <ol className="text-sm text-muted-foreground space-y-1 ml-4">
                <li>1. Large documents (over 10MB) take longer to process</li>
                <li>2. Reduce retrieval count if searches are slow</li>
                <li>3. LLM-based chunking is slower but smarter</li>
                <li>4. Wait for re-processing to complete before searching</li>
                <li>5. Check your internet connection</li>
              </ol>
            </div>
          </div>
        </section>

        {/* BEST PRACTICES */}
        <section className="border-t pt-8">
          <h2 className="text-2xl font-bold mb-4">Best Practices for Success</h2>
          
          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg p-4">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <span className="text-2xl">📚</span>
                Content Quality
              </h3>
              <ul className="text-sm space-y-2 text-muted-foreground">
                <li>• Use well-formatted, clean documents</li>
                <li>• Remove unnecessary headers/footers from PDFs</li>
                <li>• Split very large documents into sections</li>
                <li>• Use clear, concise language</li>
                <li>• Organize related content together</li>
              </ul>
            </div>

            <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <span className="text-2xl">🔍</span>
                Search Strategy
              </h3>
              <ul className="text-sm space-y-2 text-muted-foreground">
                <li>• Ask specific, focused questions</li>
                <li>• Include important keywords</li>
                <li>• Rephrase if first answer is poor</li>
                <li>• Check confidence scores</li>
                <li>• Review sources to understand answers</li>
              </ul>
            </div>

            <div className="bg-purple-50 dark:bg-purple-950 border border-purple-200 dark:border-purple-800 rounded-lg p-4">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <span className="text-2xl">⚙️</span>
                Configuration
              </h3>
              <ul className="text-sm space-y-2 text-muted-foreground">
                <li>• Start with defaults (500/50/token/5)</li>
                <li>• Use test runs to find optimal settings</li>
                <li>• Experiment with chunk sizes</li>
                <li>• Try LLM chunking for technical docs</li>
                <li>• Re-process after major setting changes</li>
              </ul>
            </div>

            <div className="bg-yellow-50 dark:bg-yellow-950 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <span className="text-2xl">🧪</span>
                Testing
              </h3>
              <ul className="text-sm space-y-2 text-muted-foreground">
                <li>• Use auto-generated questions to start</li>
                <li>• Create custom test sets for your use case</li>
                <li>• Run tests after adding content</li>
                <li>• Compare results across settings</li>
                <li>• Export results for documentation</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Footer */}
        <section className="border-t pt-8 pb-8">
          <div className="text-center">
            <h3 className="text-xl font-semibold mb-4">Need More Help?</h3>
            <p className="text-muted-foreground mb-6">
              This guide covers all major features. For technical support, contact your system administrator.
            </p>
            <Link href="/">
              <Button variant="default" size="lg" data-testid="button-return-home">
                Return to Search
              </Button>
            </Link>
          </div>
        </section>

      </div>
    </BrandedLayout>
  );
}
