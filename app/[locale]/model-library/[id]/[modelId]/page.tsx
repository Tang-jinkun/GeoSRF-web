"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  AlertCircle, ArrowLeft, CheckCircle2, Clock, Download, Eye,
  FileText, Folder, FolderOpen, Loader2, Play, X, File as FileIcon,
  LibraryBig, ExternalLink,
} from "lucide-react"
import { Link, useRouter } from "@/i18n/navigation"
import { Model, ModelRun, OutputFileInfo, modelService } from "@/app/api/modelService"
import { useTranslations } from "next-intl"
import { AssetPickerDialog } from "@/components/assets/asset-picker-dialog"
import { cn } from "@/lib/utils"
import {
  resolveUiType, isFileUiType, isDirectoryUiType, isNumericUiType, isBoolUiType,
  getFileAccept, getPickerFilterExts,
} from "@/lib/investParamUiTypes"

const ACTIVE_STATI = new Set<string>(['PENDING', 'RUNNING'])

export default function ModelDetailPage() {
  const params  = useParams()
  const router  = useRouter()
  const suiteId = params.id      as string
  const modelId = params.modelId as string
  const t       = useTranslations('ModelLibrary')

  const [model,        setModel]        = useState<Model | null>(null)
  const [loading,      setLoading]      = useState(true)
  const [activeTab,    setActiveTab]    = useState('overview')
  const [textInputs,   setTextInputs]   = useState<Record<string, string>>({})
  const [fileInputs,   setFileInputs]   = useState<Record<string, File | null>>({})
  // assetInputs: param name -> { key: asset storage key, name: display name }
  const [assetInputs,  setAssetInputs]  = useState<Record<string, { key: string; name: string }>>({})
  const [currentRun,   setCurrentRun]   = useState<ModelRun | null>(null)
  const [submitting,   setSubmitting]   = useState(false)
  const [selectedFile, setSelectedFile] = useState<OutputFileInfo | null>(null)
  const [previewText,  setPreviewText]  = useState<string | null>(null)
  const logEndRef = useRef<HTMLDivElement>(null)

  // Asset picker dialog state
  const [pickerOpen,       setPickerOpen]       = useState(false)
  const [pickerMode,       setPickerMode]       = useState<'file' | 'folder'>('file')
  const [pickerForParam,   setPickerForParam]   = useState<string>('')
  const [pickerFilterExts, setPickerFilterExts] = useState<string[] | undefined>(undefined)

  const openPicker = (paramName: string, mode: 'file' | 'folder', filterExts?: string[]) => {
    setPickerForParam(paramName)
    setPickerMode(mode)
    setPickerFilterExts(filterExts)
    setPickerOpen(true)
  }

  const handlePickerSelect = (assetKey: string, name: string) => {
    if (pickerMode === 'folder') {
      setTextInputs(prev => ({ ...prev, [pickerForParam]: assetKey }))
      // When picking from the asset library for workspace_dir, automatically
      // populate the MinIO output folder with the same storage key.
      if (pickerForParam === 'workspace_dir') {
        setTextInputs(prev => ({ ...prev, '_output_asset_folder': assetKey }))
      }
    } else {
      setAssetInputs(prev => ({ ...prev, [pickerForParam]: { key: assetKey, name } }))
      // Clear any local file selection for this param
      setFileInputs(prev => ({ ...prev, [pickerForParam]: null }))
    }
  }

  useEffect(() => {
    if (!modelId) return
    modelService.getModelById(modelId).then(m => {
      setModel(m)
      if (m?.parameters) {
        const defaults: Record<string, string> = {}
        m.parameters.forEach(p => { if (p.defaultValue) defaults[p.name] = p.defaultValue })
        setTextInputs(defaults)
      }
    }).finally(() => setLoading(false))
  }, [modelId])

  useEffect(() => {
    if (!currentRun || !ACTIVE_STATI.has(currentRun.status)) return
    const id = setInterval(async () => {
      const updated = await modelService.getModelRun(currentRun.id)
      if (!updated) return
      setCurrentRun(updated)
      if (!ACTIVE_STATI.has(updated.status)) clearInterval(id)
    }, 2000)
    return () => clearInterval(id)
  }, [currentRun?.id, currentRun?.status])

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [currentRun?.logs?.length])

  useEffect(() => {
    if (!selectedFile || !currentRun) { setPreviewText(null); return }
    const { contentType, relativePath } = selectedFile
    if (contentType.startsWith('text/') || contentType === 'application/json') {
      const url = modelService.getRunOutputFileUrl(currentRun.id, relativePath)
      fetch(url).then(r => r.text()).then(setPreviewText).catch(() => setPreviewText('(无法加载文件内容)'))
    } else {
      setPreviewText(null)
    }
  }, [selectedFile?.relativePath, currentRun?.id])

  const handleRun = useCallback(async () => {
    setSubmitting(true)
    try {
      const fd = new FormData()
      Object.entries(textInputs).forEach(([k, v]) => { if (v !== '') fd.append(k, v) })
      // Local file uploads
      Object.entries(fileInputs).forEach(([k, f]) => { if (f) fd.append(k, f) })
      // Asset library references: send as plain text (backend resolves from storage)
      Object.entries(assetInputs).forEach(([k, v]) => {
        if (v.key) fd.append(k, v.key)
      })
      const run = await modelService.createModelRun(modelId, fd)
      setCurrentRun(run)
      setSelectedFile(null)
      setPreviewText(null)
      setActiveTab('logs')
    } catch (err) {
      console.error('Failed to create run', err)
    } finally {
      setSubmitting(false)
    }
  }, [modelId, textInputs, fileInputs, assetInputs])

  if (loading) return <div className="p-8 text-center text-muted-foreground">{t('loadingDetail')}</div>
  if (!model) return (
    <div className="p-8 text-center space-y-4">
      <p className="text-muted-foreground">{t('notFound')}</p>
      <Button variant="outline" onClick={() => router.back()}>{t('goBack')}</Button>
    </div>
  )

  const orderedParams = [
    ...(model.parameters ?? []).filter(p => p.required),
    ...(model.parameters ?? []).filter(p => !p.required),
  ]
  const isActive = currentRun && ACTIVE_STATI.has(currentRun.status)

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/model-library" className="hover:text-foreground transition-colors">{t('title')}</Link>
        <span>/</span>
        <Link href={`/model-library/${suiteId}`} className="hover:text-foreground transition-colors">{suiteId}</Link>
        <span>/</span>
        <span className="text-foreground font-medium truncate">{model.name}</span>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-2xl font-bold tracking-tight">{model.name}</h2>
            <Badge variant="secondary">{model.version}</Badge>
            <Badge variant="outline">{model.category}</Badge>
            {currentRun && <RunStatusBadge status={currentRun.status} />}
          </div>
          <p className="text-sm text-muted-foreground">{model.provider}</p>
        </div>
        <Button className="gap-2 shrink-0" disabled={submitting} onClick={() => setActiveTab('run')}>
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          {t('runModel')}
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">{t('tabOverview')}</TabsTrigger>
          <TabsTrigger value="run">{t('tabRun')}</TabsTrigger>
          <TabsTrigger value="logs" className="relative">
            {t('tabLogs')}
            {isActive && <span className="ml-1.5 inline-block h-2 w-2 rounded-full bg-amber-400 animate-pulse" />}
          </TabsTrigger>
          <TabsTrigger value="outputs" disabled={currentRun?.status !== 'COMPLETED'}>
            {t('tabOutputs')}
            {currentRun?.status === 'COMPLETED' && currentRun.outputFiles.length > 0 && (
              <Badge variant="secondary" className="ml-1.5 px-1 py-0 text-xs">{currentRun.outputFiles.length}</Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Overview */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader><CardTitle className="text-base">{t('descriptionSection')}</CardTitle></CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-muted-foreground">{model.description}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">{t('parametersSection')}</CardTitle>
                  <p className="text-xs text-muted-foreground">{t('parametersDescription')}</p>
                </CardHeader>
                <CardContent className="p-0">
                  {orderedParams.length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-[200px]">{t('colParameter')}</TableHead>
                          <TableHead className="w-[90px]">{t('colType')}</TableHead>
                          <TableHead className="w-[90px]">{t('colRequired')}</TableHead>
                          <TableHead>{t('colDescription')}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {orderedParams.map(p => (
                          <TableRow key={p.id ?? p.name}>
                            <TableCell className="font-mono text-xs font-medium">{p.displayName || p.name}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className="font-mono text-xs">
                                {resolveUiType(p.name, p.type)}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {p.required
                                ? <Badge className="text-xs bg-red-50 text-red-700 border-red-200 hover:bg-red-50">{t('requiredYes')}</Badge>
                                : <Badge variant="secondary" className="text-xs">{t('requiredNo')}</Badge>}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">{p.description || ''}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="p-6 text-center text-sm text-muted-foreground">{t('noParameters')}</div>
                  )}
                </CardContent>
              </Card>
            </div>
            <div className="space-y-4">
              <Card>
                <CardHeader><CardTitle className="text-base">{t('infoSection')}</CardTitle></CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="flex justify-between"><span className="text-muted-foreground">{t('version')}</span><span className="font-medium">{model.version}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">{t('provider')}</span><span className="font-medium">{model.provider}</span></div>
                  {model.createdAt && (
                    <div className="flex justify-between"><span className="text-muted-foreground">{t('createdAt')}</span><span className="font-medium">{new Date(model.createdAt).toLocaleDateString()}</span></div>
                  )}
                </CardContent>
              </Card>
              <p className="px-1 text-xs text-muted-foreground">{t('infoNote')}</p>
              <Button variant="ghost" size="sm" className="w-full gap-2 text-muted-foreground" onClick={() => router.back()}>
                <ArrowLeft className="h-4 w-4" />{t('backToSuite')}
              </Button>
            </div>
          </div>
        </TabsContent>

        {/* Configure & Run */}
        <TabsContent value="run">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('configureTitle')}</CardTitle>
              <p className="text-xs text-muted-foreground">{t('configureDescription')}</p>
            </CardHeader>
            <CardContent className="space-y-5">
              {orderedParams.length === 0 && <p className="text-sm text-muted-foreground">{t('noParameters')}</p>}
              {orderedParams.map(param => {
                const uiType = resolveUiType(param.name, param.type)
                return (
                <div key={param.id ?? param.name} className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="text-sm font-medium leading-none">{param.displayName || param.name}</label>
                    <Badge variant="outline" className="font-mono text-xs">{uiType}</Badge>
                    {param.required && <Badge className="text-xs bg-red-50 text-red-700 border-red-200 hover:bg-red-50">{t('requiredYes')}</Badge>}
                  </div>
                  {param.description && <p className="text-xs text-muted-foreground">{param.description}</p>}

                  {isFileUiType(uiType) ? (
                    /* ── File picker card ── */
                    <div className="space-y-1.5">
                      {assetInputs[param.name] || fileInputs[param.name] ? (
                        <div className="flex items-center gap-2 rounded-lg border border-primary/40 bg-primary/5 px-3 py-2.5">
                          <FileIcon className="h-5 w-5 shrink-0 text-primary" />
                          <div className="flex-1 min-w-0">
                            <p className="truncate text-sm font-medium leading-tight">
                              {assetInputs[param.name]?.name ?? fileInputs[param.name]?.name}
                            </p>
                            <p className="text-[11px] text-muted-foreground mt-0.5">
                              {assetInputs[param.name] ? t('fromLibrary') : t('localFile')}
                            </p>
                          </div>
                          <button type="button"
                            onClick={() => {
                              setAssetInputs(prev => { const n = { ...prev }; delete n[param.name]; return n })
                              setFileInputs(prev => ({ ...prev, [param.name]: null }))
                            }}
                            className="shrink-0 rounded p-0.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                          ><X className="h-4 w-4" /></button>
                        </div>
                      ) : (
                        <button type="button"
                          onClick={() => openPicker(param.name, 'file', getPickerFilterExts(uiType))}
                          className="w-full flex items-center gap-2.5 rounded-lg border border-dashed border-input bg-muted/20 px-3 py-2 text-muted-foreground transition-colors hover:border-primary/50 hover:bg-primary/5 hover:text-primary"
                        >
                          <FolderOpen className="h-4 w-4 shrink-0" />
                          <span className="text-xs font-medium">{t('clickToSelectFile')}</span>
                          <span className="ml-auto text-[10px] opacity-60">{t('fromLibraryHint')}</span>
                        </button>
                      )}
                      <div className="flex items-center gap-1.5 pl-0.5">
                        <span className="text-[11px] text-muted-foreground">{t('orUploadLocal')}</span>
                        <label className="cursor-pointer text-[11px] text-primary underline-offset-2 hover:underline">
                          {t('browseLocalFile')}
                          <input type="file" className="sr-only"
                            accept={getFileAccept(uiType)}
                            onChange={e => {
                              const f = e.target.files?.[0] ?? null
                              setFileInputs(prev => ({ ...prev, [param.name]: f }))
                              setAssetInputs(prev => { const n = { ...prev }; delete n[param.name]; return n })
                            }} />
                        </label>
                      </div>
                    </div>

                  ) : isDirectoryUiType(uiType) ? (
                    /* ── Folder picker card ── */
                    <div className="space-y-1.5">
                      {textInputs[param.name] ? (
                        <div className="flex items-center gap-2 rounded-lg border border-amber-400/50 bg-amber-50/50 dark:bg-amber-900/10 px-3 py-2.5">
                          <Folder className="h-5 w-5 shrink-0 text-amber-500" />
                          <p className="flex-1 truncate font-mono text-sm text-foreground">{textInputs[param.name]}</p>
                          <button type="button"
                            onClick={() => setTextInputs(prev => {
                              const n = { ...prev }
                              delete n[param.name]
                              // also clear the companion asset folder
                              if (param.name === 'workspace_dir') delete n['_output_asset_folder']
                              return n
                            })}
                            className="shrink-0 rounded p-0.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                          ><X className="h-4 w-4" /></button>
                        </div>
                      ) : (
                        <button type="button"
                          onClick={() => openPicker(param.name, 'folder')}
                          className="w-full flex items-center gap-2.5 rounded-lg border border-dashed border-input bg-muted/20 px-3 py-2 text-muted-foreground transition-colors hover:border-amber-400/70 hover:bg-amber-50/50 hover:text-amber-600 dark:hover:bg-amber-900/10"
                        >
                          <Folder className="h-4 w-4 shrink-0" />
                          <span className="text-xs font-medium">{t('clickToSelectFolder')}</span>
                          <span className="ml-auto text-[10px] opacity-60">{t('workingDirHint')}</span>
                        </button>
                      )}
                      {/* ── Asset storage folder companion (workspace_dir only) ── */}
                      {param.name === 'workspace_dir' && (
                        <div className="flex items-center gap-2 rounded-md border border-dashed border-sky-300 bg-sky-50/40 px-3 py-1.5 dark:bg-sky-900/10">
                          <LibraryBig className="h-3.5 w-3.5 shrink-0 text-sky-500" />
                          <span className="text-[11px] text-sky-700 dark:text-sky-400 shrink-0 whitespace-nowrap">{t('assetOutputFolder')}</span>
                          <Input
                            className="h-6 border-0 bg-transparent p-0 text-xs font-mono shadow-none focus-visible:ring-0 placeholder:text-muted-foreground/50"
                            placeholder="e.g. carbon  or  my-project/run-01"
                            value={textInputs['_output_asset_folder'] ?? ''}
                            onChange={e => setTextInputs(prev => ({ ...prev, '_output_asset_folder': e.target.value }))}
                          />
                        </div>
                      )}
                    </div>

                  ) : isBoolUiType(uiType) ? (
                    <div className="flex items-center gap-2">
                      <input id={`p-${param.id ?? param.name}`} type="checkbox" className="h-4 w-4 rounded border-gray-300"
                        checked={textInputs[param.name] === 'true'}
                        onChange={e => setTextInputs(prev => ({ ...prev, [param.name]: String(e.target.checked) }))} />
                      <label htmlFor={`p-${param.id ?? param.name}`} className="text-sm text-muted-foreground">{t('boolEnabled')}</label>
                    </div>

                  ) : (
                    <Input type={isNumericUiType(uiType) ? 'number' : 'text'}
                      placeholder={param.defaultValue ?? (isNumericUiType(uiType) ? '0' : t('enterValue'))}
                      value={textInputs[param.name] ?? ''}
                      onChange={e => setTextInputs(prev => ({ ...prev, [param.name]: e.target.value }))} />
                  )}
                </div>
                )
              })}
              <Separator />
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">{t('runNote')}</p>
                <Button onClick={handleRun} disabled={submitting} className="gap-2">
                  {submitting ? <><Loader2 className="h-4 w-4 animate-spin" />{t('submitting')}</> : <><Play className="h-4 w-4" />{t('runModel')}</>}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Execution Logs */}
        <TabsContent value="logs">
          {!currentRun ? (
            <div className="flex flex-col items-center justify-center gap-4 rounded-lg border border-dashed py-20 text-muted-foreground">
              <Clock className="h-8 w-8" />
              <p className="text-sm">{t('noRunYet')}</p>
              <Button variant="outline" size="sm" onClick={() => setActiveTab('run')}>{t('goToRun')}</Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <RunStatusBadge status={currentRun.status} />
                  <span className="font-mono text-xs text-muted-foreground">{t('runId')}: {currentRun.id}</span>
                </div>
                <span className="text-xs text-muted-foreground">{t('started')}: {new Date(currentRun.createdAt).toLocaleString()}</span>
              </div>
              <div className="overflow-hidden rounded-lg border bg-slate-950">
                <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2">
                  <span className="font-mono text-xs text-slate-400">{t('logConsole')}</span>
                  {isActive && <span className="flex items-center gap-1.5 text-xs text-amber-400"><Loader2 className="h-3 w-3 animate-spin" />{t('logRunning')}</span>}
                  {currentRun.status === 'COMPLETED' && <span className="flex items-center gap-1.5 text-xs text-green-400"><CheckCircle2 className="h-3 w-3" />{t('logDone')}</span>}
                  {currentRun.status === 'FAILED' && <span className="flex items-center gap-1.5 text-xs text-red-400"><AlertCircle className="h-3 w-3" />{t('logFailed')}</span>}
                </div>
                <ScrollArea className="h-96">
                  <div className="space-y-0.5 p-4 font-mono text-xs text-slate-100">
                    {currentRun.logs.length === 0
                      ? <span className="text-slate-500">{t('logWaiting')}</span>
                      : currentRun.logs.map((line, i) => (
                          <div key={i} className={line.includes('ERROR')?'text-red-400':line.includes('WARN')?'text-amber-400':line.includes('INFO')?'text-slate-200':'text-slate-400'}>{line}</div>
                        ))}
                    <div ref={logEndRef} />
                  </div>
                </ScrollArea>
              </div>
              {currentRun.errorMessage && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3">
                  <p className="text-xs font-medium text-red-700">{t('errorLabel')}: {currentRun.errorMessage}</p>
                </div>
              )}
              {currentRun.status === 'COMPLETED' && (
                <div className="flex justify-end">
                  <Button size="sm" variant="outline" className="gap-2" onClick={() => setActiveTab('outputs')}>
                    <Eye className="h-4 w-4" />{t('viewOutputs')}
                    {currentRun.outputFiles.length > 0 && <Badge variant="secondary" className="px-1 py-0 text-xs">{currentRun.outputFiles.length}</Badge>}
                  </Button>
                </div>
              )}
            </div>
          )}
        </TabsContent>

        {/* Output Files */}
        <TabsContent value="outputs">
          {currentRun?.status === 'COMPLETED' ? (
            <div className="space-y-3">
              {/* Top bar: open whole run folder in asset library */}
              <div className="flex justify-end">
                <Link href={`/assets?folder=${currentRun.outputAssetFolder ?? 'runs/' + currentRun.id}`}>
                  <Button variant="outline" size="sm" className="gap-2">
                    <LibraryBig className="h-4 w-4" />{t('openInLibrary')}
                  </Button>
                </Link>
              </div>
              <div className="grid gap-4 lg:grid-cols-5">
              <div className="lg:col-span-2">
                <Card className="h-full">
                  <CardHeader className="pb-2"><CardTitle className="text-sm">{t('outputFilesTitle')}</CardTitle></CardHeader>
                  <CardContent className="p-0">
                    {currentRun.outputFiles.length === 0
                      ? <p className="p-4 text-sm text-muted-foreground">{t('noOutputFiles')}</p>
                      : <div className="divide-y">
                          {currentRun.outputFiles.map(f => (
                            <button key={f.relativePath} onClick={() => setSelectedFile(f)}
                              className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-accent ${selectedFile?.relativePath===f.relativePath?'bg-accent':''}`}>
                              <FileText className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-medium">{f.name}</p>
                                <p className="mt-0.5 text-xs text-muted-foreground">{formatBytes(f.size)}  {f.contentType}</p>
                              </div>
                              {f.assetKey && (
                                <Link href={`/assets/preview?key=${encodeURIComponent(f.assetKey)}`}
                                  onClick={e => e.stopPropagation()}
                                  className="shrink-0 rounded p-0.5 text-muted-foreground hover:text-primary transition-colors"
                                  title={t('openInLibrary')}>
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </Link>
                              )}
                            </button>
                          ))}
                        </div>}
                  </CardContent>
                </Card>
              </div>
              <div className="lg:col-span-3">
                {!selectedFile ? (
                  <div className="flex h-full flex-col items-center justify-center gap-3 rounded-lg border border-dashed py-16 text-muted-foreground">
                    <FolderOpen className="h-8 w-8" /><p className="text-sm">{t('selectFileToPreview')}</p>
                  </div>
                ) : (
                  <Card>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between gap-2">
                        <CardTitle className="truncate text-sm">{selectedFile.name}</CardTitle>
                        <div className="flex items-center gap-1 shrink-0">
                          {selectedFile.assetKey && (
                            <Link href={`/assets/preview?key=${encodeURIComponent(selectedFile.assetKey)}`}>
                              <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs">
                                <LibraryBig className="h-3 w-3" />{t('openInLibrary')}
                              </Button>
                            </Link>
                          )}
                          <a href={modelService.getRunOutputFileUrl(currentRun.id, selectedFile.relativePath)} download={selectedFile.name}>
                            <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs"><Download className="h-3 w-3" />{t('download')}</Button>
                          </a>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <OutputPreview file={selectedFile} runId={currentRun.id} previewText={previewText} />
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-4 rounded-lg border border-dashed py-20 text-muted-foreground">
              <FileText className="h-8 w-8" /><p className="text-sm">{t('runFirstToSeeOutputs')}</p>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Asset picker dialog */}
      <AssetPickerDialog
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={handlePickerSelect}
        mode={pickerMode}
        filterExtensions={pickerFilterExts}
      />
    </div>
  )
}

function RunStatusBadge({ status }: { status: string }) {
  const t = useTranslations('ModelLibrary')
  if (status === 'COMPLETED') return <Badge className="gap-1 border-green-200 bg-green-100 text-green-700 hover:bg-green-100"><CheckCircle2 className="h-3 w-3" />{t('statusCompleted')}</Badge>
  if (status === 'RUNNING')   return <Badge className="gap-1 border-amber-200 bg-amber-100 text-amber-700 hover:bg-amber-100"><Loader2 className="h-3 w-3 animate-spin" />{t('statusRunning')}</Badge>
  if (status === 'PENDING')   return <Badge variant="secondary" className="gap-1"><Clock className="h-3 w-3" />{t('statusPending')}</Badge>
  if (status === 'FAILED')    return <Badge variant="destructive" className="gap-1"><AlertCircle className="h-3 w-3" />{t('statusFailed')}</Badge>
  return <Badge variant="outline">{status}</Badge>
}

interface OutputPreviewProps {
  file: OutputFileInfo
  runId: string
  previewText: string | null
}
function OutputPreview({ file, runId, previewText }: OutputPreviewProps) {
  const t   = useTranslations('ModelLibrary')
  const url = modelService.getRunOutputFileUrl(runId, file.relativePath)
  const ct  = file.contentType

  if (ct === 'text/csv' && previewText) {
    const rows    = previewText.trim().split('\n').map(l => l.split(','))
    const headers = rows[0] ?? []
    const data    = rows.slice(1, 501)
    return (
      <ScrollArea className="h-72 rounded-md border">
        <Table>
          <TableHeader><TableRow>{headers.map((h,i) => <TableHead key={i} className="text-xs whitespace-nowrap">{h.trim()}</TableHead>)}</TableRow></TableHeader>
          <TableBody>{data.map((row,i) => <TableRow key={i}>{row.map((cell,j) => <TableCell key={j} className="text-xs">{cell.trim()}</TableCell>)}</TableRow>)}</TableBody>
        </Table>
      </ScrollArea>
    )
  }
  if ((ct === 'text/plain' || ct === 'application/json') && previewText) {
    return (
      <ScrollArea className="h-72 rounded-md border bg-muted/30 p-3">
        <pre className="whitespace-pre-wrap break-all font-mono text-xs text-muted-foreground">{previewText}</pre>
      </ScrollArea>
    )
  }
  if (ct === 'image/png' || ct === 'image/jpeg' || ct === 'image/gif') {
    return (
      <div className="flex items-center justify-center rounded-md bg-muted/20 p-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={file.name} className="max-h-72 max-w-full rounded object-contain" />
      </div>
    )
  }
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-10 text-muted-foreground">
      <FileText className="h-10 w-10" />
      <p className="text-sm">{t('previewNotAvailable')}</p>
      <a href={url} download={file.name}><Button variant="outline" size="sm" className="gap-2"><Download className="h-4 w-4" />{t('download')}</Button></a>
    </div>
  )
}

function formatBytes(bytes: number): string {
  if (bytes < 1024)        return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / 1024 / 1024).toFixed(1) + ' MB'
}