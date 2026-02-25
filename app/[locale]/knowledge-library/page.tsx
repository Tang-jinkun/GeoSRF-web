'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Database, Plus } from "lucide-react"
import { Link, usePathname } from '@/i18n/navigation'
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { knowledgeService } from "@/app/api/knowledgeService"
import { useTranslations } from 'next-intl'
import { useLocale } from 'next-intl'

interface KnowledgeBase {
  id: string
  name: string
  description: string
  createdAt: string
  documentCount?: number
}

export default function KnowledgeLibraryPage() {
  const [kbs, setKbs] = useState<KnowledgeBase[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const t = useTranslations('KnowledgeLibrary')
  const locale = useLocale()

  const fetchKBs = async () => {
    try {
      const data = await knowledgeService.listKnowledgeBases()
      setKbs(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchKBs()
  }, [])

  const handleCreate = async () => {
    try {
      await knowledgeService.createKnowledgeBase({ name: newName, description: newDesc })
      setOpen(false)
      setNewName('')
      setNewDesc('')
      fetchKBs()
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-balance">
            {t('title')}
          </h2>
          <p className="text-muted-foreground">
            {t('description')}
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              {t('newKnowledgeBase')}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t('createTitle')}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="name">{t('name')}</Label>
                <Input id="name" value={newName} onChange={(e) => setNewName(e.target.value)} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="desc">{t('descriptionLabel')}</Label>
                <Textarea id="desc" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={handleCreate}>{t('create')}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {loading ? (
          <div>{t('loading')}</div>
        ) : kbs.map((kb) => (
          <Link href={`/knowledge-library/${kb.id}`} key={kb.id}>
            <Card className="hover:bg-muted/50 transition-colors cursor-pointer h-full">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-base font-medium">
                  {kb.name}
                </CardTitle>
                <Database className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground line-clamp-2 min-h-[40px]">
                  {kb.description || t('noDescription')}
                </p>
                <p className="mt-4 text-xs text-muted-foreground">
                  {t('created')} {new Date(kb.createdAt).toLocaleDateString()}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
        {kbs.length === 0 && !loading && (
          <div className="col-span-3 text-center text-muted-foreground py-10">
            {t('noResults')}
          </div>
        )}
      </div>
    </div>
  )
}
