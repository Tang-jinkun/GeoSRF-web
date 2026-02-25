'use client'

import { useEffect, useState, useRef } from 'react'
import { useParams } from 'next/navigation'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { FileText, Upload, RefreshCw, Trash2, ArrowLeft, MoreVertical, File, ChevronLeft, ChevronRight, Loader2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import Link from 'next/link'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Slider } from "@/components/ui/slider"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner" // Assuming sonner is installed, or use useToast
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Textarea } from "@/components/ui/textarea"
import { Search } from "lucide-react"
import { knowledgeService } from "@/app/api/knowledgeService"

interface Document {
  id: string
  filename: string
  status: string
  chunkCount: number
  createdAt: string
}

interface KnowledgeBase {
  id: string
  name: string
  description: string
  retrievalStrategy: string
  topK: number
  scoreThreshold: number
  rerankEnabled: boolean
  rerankModel?: string
  embeddingModel?: string
  chunkStrategy?: string
  chunkSize?: number
  overlap?: number
}

interface ChunkMeta {
  id: string
  content: string
  sequence: number
  metadata: string // JSON string
  createdAt: string
}

export default function KnowledgeBaseDetailPage() {
  const params = useParams()
  const id = params.id as string
  const [docs, setDocs] = useState<Document[]>([])
  const [kb, setKb] = useState<KnowledgeBase | null>(null)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)

  const [selectedDocChunks, setSelectedDocChunks] = useState<ChunkMeta[]>([])
  const [isChunkDialogOpen, setIsChunkDialogOpen] = useState(false)
  const [loadingChunks, setLoadingChunks] = useState(false)
  const [chunkPage, setChunkPage] = useState(0)
  const [hasMoreChunks, setHasMoreChunks] = useState(true)
  const [currentDocId, setCurrentDocId] = useState<string | null>(null)
  const [chunkSearchQuery, setChunkSearchQuery] = useState("")
  const [chunkPageSize, setChunkPageSize] = useState(10)

  // Retrieval Debug State
  const [retrievalQuery, setRetrievalQuery] = useState("")
  const [retrievalResults, setRetrievalResults] = useState<any>(null)
  const [isRetrieving, setIsRetrieving] = useState(false)

  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)

  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [chunkTotalPages, setChunkTotalPages] = useState(0)

  const handleRetrievalDebug = async () => {
    if (!retrievalQuery.trim() || !kb) return
    setIsRetrieving(true)
    setRetrievalResults(null)
    try {
      const data = await knowledgeService.ragDebug({
        query: retrievalQuery,
        kbId: id,
        retrievalStrategy: kb.retrievalStrategy,
        topK: kb.topK,
        scoreThreshold: kb.scoreThreshold,
        rerankEnabled: kb.rerankEnabled,
        rerankModel: kb.rerankModel
      })
      setRetrievalResults(data)
    } catch (err) {
      console.error(err)
    } finally {
      setIsRetrieving(false)
    }
  }

  const fetchChunks = async (docId: string, page: number, size: number, query: string, reset: boolean = false) => {
    setLoadingChunks(true)
    try {
      const data = await knowledgeService.fetchChunks(docId, {
        page,
        size,
        query: query.trim() ? query.trim() : undefined
      })
      const newChunks = data.content
      
      setSelectedDocChunks(newChunks)
      setHasMoreChunks(!data.last)
      setChunkPage(page)
      setChunkTotalPages(data.totalPages)
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingChunks(false)
    }
  }

  const handleViewChunks = async (docId: string) => {
    setIsChunkDialogOpen(true)
    setCurrentDocId(docId)
    setChunkPage(0)
    setHasMoreChunks(true)
    setChunkSearchQuery("")
    setChunkPageSize(10)
    setChunkTotalPages(0)
    // Initial fetch
    await fetchChunks(docId, 0, 10, "", true)
  }

  const handlePageChange = (newPage: number) => {
    if (!currentDocId || newPage < 0 || newPage >= chunkTotalPages) return
    fetchChunks(currentDocId, newPage, chunkPageSize, chunkSearchQuery, true)
  }

  const handleChunkSearch = () => {
    if (!currentDocId) return
    setChunkPage(0)
    setHasMoreChunks(true)
    fetchChunks(currentDocId, 0, chunkPageSize, chunkSearchQuery, true)
  }

  const handlePageSizeChange = (value: string) => {
    const newSize = parseInt(value)
    setChunkPageSize(newSize)
    if (currentDocId) {
      setChunkPage(0)
      setHasMoreChunks(true)
      fetchChunks(currentDocId, 0, newSize, chunkSearchQuery, true)
    }
  }

  const handleUploadConfirm = async () => {
    if (!selectedFile || !kb) return
    
    setUploading(true)
    try {
      // 1. Save Configuration First (Ingestion Settings)
      await knowledgeService.updateKnowledgeBase(id, kb)

      // 2. Upload File
      await knowledgeService.uploadDocument(id, selectedFile)
      fetchDocs()
      toast.success("Document uploaded and processing started")
      setIsUploadDialogOpen(false)
      setSelectedFile(null)
    } catch (err) {
      console.error(err)
      toast.error("An error occurred during upload")
    } finally {
      setUploading(false)
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) {
      setSelectedFile(e.target.files[0])
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files?.length) {
      setSelectedFile(e.dataTransfer.files[0])
    }
  }

  const handleSelectClick = () => {
    fileInputRef.current?.click()
  }

  const fetchKb = async () => {
    try {
      const data = await knowledgeService.getKnowledgeBase(id)
      setKb(data)
    } catch (err) {
      console.error(err)
    }
  }

  const fetchDocs = async () => {
    try {
      const data = await knowledgeService.listDocuments(id)
      setDocs(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (id) {
      fetchKb()
      fetchDocs()

      // SSE connection
      const eventSource = new EventSource(knowledgeService.streamDocumentsUrl(id))
      
      eventSource.onmessage = (event) => {
        try {
          const updatedDoc: Document = JSON.parse(event.data)
          
          setDocs(prevDocs => {
            const index = prevDocs.findIndex(d => d.id === updatedDoc.id)
            if (index !== -1) {
              const newDocs = [...prevDocs]
              newDocs[index] = { ...newDocs[index], ...updatedDoc }
              return newDocs
            } else {
              return [updatedDoc, ...prevDocs]
            }
          })
        } catch (e) {
          console.error("Failed to parse SSE message", e)
        }
      }

      eventSource.onerror = (err) => {
        console.error("SSE connection error", err)
        eventSource.close()
      }

      return () => {
        eventSource.close()
      }
    }
  }, [id])

  const handleSaveConfig = async () => {
    if (!kb) return
    setSaving(true)
    try {
      await knowledgeService.updateKnowledgeBase(id, kb)
      toast.success("Configuration saved successfully")
    } catch (err) {
      console.error(err)
      toast.error("Failed to save configuration")
    } finally {
      setSaving(false)
    }
  }

  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)

  const confirmDelete = (docId: string) => {
    setDeletingId(docId)
    setIsDeleteDialogOpen(true)
  }

  const handleDelete = async () => {
    if (!deletingId) return
    
    try {
      await knowledgeService.deleteDocument(deletingId)
      fetchDocs()
    } catch (err) {
      console.error(err)
    } finally {
      setIsDeleteDialogOpen(false)
      setDeletingId(null)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED': return 'default'
      case 'FAILED': return 'destructive'
      case 'UPLOADING':
      case 'PARSING':
      case 'CHUNKING':
      case 'EMBEDDING': return 'secondary'
      default: return 'outline'
    }
  }

  return (
    <div className="h-full overflow-y-auto container mx-auto py-8 space-y-8">
      {/* Header Section */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <Link href="/en/knowledge-library">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Knowledge Base Details</h1>
            <p className="text-muted-foreground">Manage your documents and settings for ID: {id}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchDocs}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setIsUploadDialogOpen(true)}>
            <Upload className="mr-2 h-4 w-4" />
            Upload Document
          </Button>
        </div>
      </div>

      {/* Documents Grid */}
      <Tabs defaultValue="documents" className="w-full">
        <TabsList>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="debug">Retrieval & Settings</TabsTrigger>
        </TabsList>
        
        <TabsContent value="documents" className="space-y-4">
          <div className="flex items-center justify-between">
             <h2 className="text-xl font-semibold tracking-tight">Documents ({docs.length})</h2>
          </div>
          
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
               {[1, 2, 3, 4].map((i) => (
                 <Card key={i} className="animate-pulse h-48 bg-muted/50" />
               ))}
            </div>
          ) : docs.length === 0 ? (
            <div className="flex flex-col items-center justify-center min-h-[300px] border-2 border-dashed rounded-lg p-8 text-center animate-in fade-in-50">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-secondary/50">
                <FileText className="h-6 w-6 text-muted-foreground" />
              </div>
              <h3 className="mt-4 text-lg font-semibold">No documents yet</h3>
              <p className="mb-4 mt-2 text-sm text-muted-foreground max-w-sm">
                Upload documents to start building your knowledge base. Supported formats: PDF, DOCX, MD, TXT, JSON, JSONL, CSV, Excel, HTML.
              </p>
              <Button variant="outline" onClick={() => setIsUploadDialogOpen(true)} disabled={uploading}>
                <Upload className="mr-2 h-4 w-4" />
                Upload Document
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {docs.map((doc) => (
                <Card key={doc.id} className="group relative flex flex-col transition-all hover:shadow-md">
                  <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                    <div className="flex items-center gap-2">
                       <div className="p-2 bg-primary/10 rounded-md">
                          <FileText className="h-5 w-5 text-primary" />
                       </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 -mr-2">
                          <MoreVertical className="h-4 w-4" />
                          <span className="sr-only">Open menu</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleViewChunks(doc.id)}>
                          <FileText className="mr-2 h-4 w-4" />
                          View Chunks
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => confirmDelete(doc.id)} className="text-destructive focus:text-destructive">
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </CardHeader>
                  <CardContent className="flex-1">
                    <div className="space-y-1">
                      <h3 className="font-semibold leading-none truncate" title={doc.filename}>
                        {doc.filename}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                         {new Date(doc.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center gap-2">
                       <Badge variant={getStatusColor(doc.status) as any} className="text-[10px] px-2 py-0.5 h-5 flex items-center gap-1">
                          {['UPLOADING', 'PARSING', 'CHUNKING', 'EMBEDDING'].includes(doc.status) && (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          )}
                          {doc.status}
                       </Badge>
                       {doc.chunkCount > 0 && (
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <File className="h-3 w-3" /> {doc.chunkCount} chunks
                          </span>
                       )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="debug">
          <div className="grid gap-6 md:grid-cols-2 h-[calc(100vh-200px)]">
            <Card className="flex flex-col h-full overflow-hidden">
              <CardHeader>
                <CardTitle>Retrieval Settings & Test</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 overflow-y-auto space-y-6">
                {kb && (
                  <div className="space-y-6 border-b pb-6">
                    <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                          <Label>Retrieval Strategy</Label>
                          <Select 
                            value={kb.retrievalStrategy} 
                            onValueChange={(val) => setKb({...kb, retrievalStrategy: val})}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="hybrid">Hybrid Search</SelectItem>
                              <SelectItem value="vector">Vector Search</SelectItem>
                              <SelectItem value="keyword">Keyword Search</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        
                        <div className="space-y-2">
                          <Label>Rerank Model</Label>
                          <Select 
                            value={kb.rerankEnabled ? (kb.rerankModel || "BAAI/bge-reranker-base") : "disabled"}
                            onValueChange={(val) => {
                                if (val === "disabled") {
                                    setKb({...kb, rerankEnabled: false, rerankModel: undefined})
                                } else {
                                    setKb({...kb, rerankEnabled: true, rerankModel: val})
                                }
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select a model" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="disabled">Disabled</SelectItem>
                              <SelectItem value="BAAI/bge-reranker-base">BAAI/bge-reranker-base</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <Label>Top K ({kb.topK})</Label>
                          </div>
                          <Slider 
                            value={[kb.topK]} 
                            min={1} 
                            max={20} 
                            step={1} 
                            onValueChange={(vals) => setKb({...kb, topK: vals[0]})} 
                          />
                        </div>

                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <Label>Score Threshold ({kb.scoreThreshold})</Label>
                          </div>
                          <Slider 
                            value={[kb.scoreThreshold]} 
                            min={0} 
                            max={1} 
                            step={0.05} 
                            onValueChange={(vals) => setKb({...kb, scoreThreshold: vals[0]})} 
                          />
                        </div>
                    </div>
                    
                    <Button variant="outline" size="sm" onClick={handleSaveConfig} disabled={saving} className="w-full">
                      {saving ? "Saving Configuration..." : "Save Settings to Knowledge Base"}
                    </Button>
                  </div>
                )}

                <div className="space-y-2">
                  <Label>Test Query</Label>
                  <Textarea 
                    placeholder="Enter a question to test retrieval..." 
                    value={retrievalQuery}
                    onChange={(e) => setRetrievalQuery(e.target.value)}
                    className="min-h-[100px]"
                  />
                </div>
                <Button 
                  className="w-full" 
                  onClick={handleRetrievalDebug} 
                  disabled={isRetrieving || !retrievalQuery.trim()}
                >
                  {isRetrieving ? (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                      Retrieving...
                    </>
                  ) : (
                    <>
                      <Search className="mr-2 h-4 w-4" />
                      Test Retrieval
                    </>
                  )}
                </Button>
                
                {retrievalResults && (
                  <div className="space-y-2 mt-4 pt-4 border-t">
                    <h3 className="font-semibold text-sm">Generated Answer (Mock)</h3>
                    <div className="p-3 bg-muted rounded-md text-sm">
                      {retrievalResults.answer}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="flex flex-col overflow-hidden h-full">
              <CardHeader>
                <CardTitle>
                  Retrieved Chunks 
                  {retrievalResults && <Badge className="ml-2" variant="secondary">{retrievalResults.count} found</Badge>}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex-1 overflow-hidden p-0">
                <ScrollArea className="h-full px-6 pb-6">
                  {!retrievalResults ? (
                    <div className="flex flex-col items-center justify-center h-40 text-muted-foreground text-sm">
                      <Search className="h-8 w-8 mb-2 opacity-20" />
                      Enter a query to see retrieved chunks
                    </div>
                  ) : (
                    <div className="space-y-4 pt-2">
                      {retrievalResults.chunks.map((chunk: any, i: number) => (
                        <Card key={i} className="border-l-4 border-l-primary">
                          <CardHeader className="py-2 px-4 bg-muted/20">
                            <div className="flex justify-between items-center text-xs">
                              <span className="font-semibold">Rank #{i + 1}</span>
                              <Badge variant="outline">Score: {chunk.score?.toFixed(4) || "N/A"}</Badge>
                            </div>
                          </CardHeader>
                          <CardContent className="py-3 px-4 text-sm">
                            {chunk.content}
                          </CardContent>
                          <CardFooter className="py-2 px-4 bg-muted/10 text-[10px] text-muted-foreground flex justify-between">
                            <span>ID: {chunk.id?.substring(0, 8)}...</span>
                            <span>Doc: {chunk.documentId?.substring(0, 8)}...</span>
                          </CardFooter>
                        </Card>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the document
              and remove its data from our servers.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={isChunkDialogOpen} onOpenChange={setIsChunkDialogOpen}>
        <DialogContent className="max-w-[80vw] h-[80vh]">
          <DialogHeader>
            <DialogTitle>Document Chunks</DialogTitle>
            <DialogDescription>
              View and search text chunks generated from this document.
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex gap-4 py-2">
            <div className="flex-1 flex gap-2">
              <Input 
                placeholder="Search chunk content..." 
                value={chunkSearchQuery}
                onChange={(e) => setChunkSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleChunkSearch()}
              />
              <Button variant="secondary" onClick={handleChunkSearch}>
                <Search className="h-4 w-4" />
              </Button>
            </div>
            <div className="w-32">
              <Select value={chunkPageSize.toString()} onValueChange={handlePageSizeChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Size" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10 / page</SelectItem>
                  <SelectItem value="20">20 / page</SelectItem>
                  <SelectItem value="30">30 / page</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <ScrollArea className="h-full pr-4">
            {selectedDocChunks.length > 0 ? (
              <div className="space-y-4">
                {selectedDocChunks.map((chunk) => (
                  <Card key={chunk.id}>
                    <CardHeader className="py-3 bg-muted/30">
                      <div className="flex justify-between items-center text-xs text-muted-foreground">
                        <span>Chunk #{chunk.sequence}</span>
                        <span>{chunk.content.length} chars</span>
                      </div>
                    </CardHeader>
                    <CardContent className="py-3 text-sm whitespace-pre-wrap font-mono">
                      {chunk.content}
                    </CardContent>
                    {chunk.metadata && (
                      <CardFooter className="py-2 bg-muted/10 border-t">
                        <code className="text-[10px] text-muted-foreground w-full truncate">
                          Metadata: {chunk.metadata}
                        </code>
                      </CardFooter>
                    )}
                  </Card>
                ))}
              </div>
            ) : loadingChunks ? (
              <div className="flex justify-center items-center h-40">
                <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="text-center text-muted-foreground py-10">
                No chunks found for this document.
              </div>
            )}
          </ScrollArea>
          
          {chunkTotalPages > 0 && (
            <div className="flex items-center justify-between py-2 border-t mt-auto">
              <div className="text-sm text-muted-foreground">
                Page {chunkPage + 1} of {chunkTotalPages}
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(chunkPage - 1)}
                  disabled={chunkPage === 0 || loadingChunks}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(chunkPage + 1)}
                  disabled={chunkPage >= chunkTotalPages - 1 || loadingChunks}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
        <DialogContent className="max-w-[60vw]">
          <DialogHeader>
            <DialogTitle>Upload Document & Configure Ingestion</DialogTitle>
            <DialogDescription>
              Select a document and configure how it should be processed.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6 py-4">
            <div 
              className={`border-2 border-dashed rounded-lg p-10 text-center cursor-pointer transition-colors ${
                isDragging ? "border-primary bg-primary/10" : "border-muted-foreground/25 hover:border-primary/50"
              }`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={handleSelectClick}
            >
              <Input 
                type="file" 
                ref={fileInputRef}
                onChange={handleFileSelect}
                className="hidden"
              />
              <div className="flex flex-col items-center gap-2">
                <div className="p-3 bg-muted rounded-full">
                  <Upload className="h-6 w-6 text-muted-foreground" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium">
                    {selectedFile ? selectedFile.name : "Click or drag file to upload"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Supported formats: PDF, DOCX, MD, TXT, JSON, CSV
                  </p>
                </div>
                {selectedFile && (
                  <Badge variant="secondary" className="mt-2">
                    {(selectedFile.size / 1024).toFixed(2)} KB
                  </Badge>
                )}
              </div>
            </div>

            {kb && (
              <div className="space-y-4 border rounded-md p-4 bg-muted/20">
                <h3 className="font-semibold text-sm mb-2">Ingestion Settings</h3>
                
                <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Chunking Strategy</Label>
                      <Select 
                        value={kb.chunkStrategy || "fixed"} 
                        onValueChange={(val) => setKb({...kb, chunkStrategy: val})}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="fixed">Fixed Size (Token/Char)</SelectItem>
                          <SelectItem value="paragraph">Paragraph Split</SelectItem>
                          <SelectItem value="heading">Heading Aware (Markdown)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Embedding Model</Label>
                       <Select 
                        value={kb.embeddingModel || "text-embedding-ada-002"} 
                        onValueChange={(val) => setKb({...kb, embeddingModel: val})}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="text-embedding-ada-002">OpenAI (Ada-002)</SelectItem>
                          <SelectItem value="text-embedding-3-small">OpenAI (3-Small)</SelectItem>
                          <SelectItem value="bge-m3">BGE-M3 (Local)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                     <div className="space-y-2">
                      <div className="flex justify-between">
                        <Label>Chunk Size ({kb.chunkSize || 500})</Label>
                      </div>
                      <Slider 
                        value={[kb.chunkSize || 500]} 
                        min={100} 
                        max={2000} 
                        step={50} 
                        onValueChange={(vals) => setKb({...kb, chunkSize: vals[0]})} 
                      />
                    </div>
                     <div className="space-y-2">
                      <div className="flex justify-between">
                        <Label>Overlap ({kb.overlap || 50})</Label>
                      </div>
                      <Slider 
                        value={[kb.overlap || 50]} 
                        min={0} 
                        max={500} 
                        step={10} 
                        onValueChange={(vals) => setKb({...kb, overlap: vals[0]})} 
                      />
                    </div>
                  </div>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsUploadDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleUploadConfirm} disabled={!selectedFile || uploading}>
              {uploading ? "Processing..." : "Upload & Process"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
