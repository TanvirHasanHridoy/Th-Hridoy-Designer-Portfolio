import { ArrowUpRight, Download } from 'lucide-react'
import type { Project } from '../../data/projects'
import { APK_URL } from '../../data/media'
import { useCopy } from '../../i18n'
import { GithubMark } from './BrandIcons'

/** Ways out of a project: the live site, the source, the app file once it exists. */
export default function ProjectLinks({ project, className = '' }: { project: Project; className?: string }) {
  const t = useCopy().work
  const apk = project.id === 'naptrip' ? APK_URL : null
  return (
    <>
      {project.demo && (
        <a href={project.demo} target="_blank" rel="noreferrer" className={`pill ${className}`}>
          {t.openLive}
          <span className="sr-only">: {project.title}</span>
          <ArrowUpRight size={16} aria-hidden />
        </a>
      )}
      {apk && (
        <a href={apk} className={`pill ${className}`}>
          {t.download}
          <Download size={16} aria-hidden />
        </a>
      )}
      {project.href && (
        <a href={project.href} target="_blank" rel="noreferrer" className={`pill ${className}`}>
          {t.viewSource}
          <span className="sr-only">: {project.title}</span>
          <GithubMark aria-hidden />
        </a>
      )}
    </>
  )
}
