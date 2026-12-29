import { Fragment, type ElementType } from 'react'

interface LinesProps {
  /** One entry per visual line — authored for responsive clamp() sizing */
  lines: readonly string[]
  as?: ElementType
  className?: string
}

/** A heading set line by line. */
export default function Lines({ lines, as: Tag = 'h2', className = '' }: LinesProps) {
  return (
    <Tag className={className}>
      {lines.map((line, i) => (
        <span key={line} className="block">
          {line.split(' ').map((word, w) => (
            <Fragment key={w}>
              {w > 0 && ' '}
              {/* no break inside short words like "full-stack" */}
              {word.includes('-') && word.length < 13 ? <span className="whitespace-nowrap">{word}</span> : word}
            </Fragment>
          ))}
          {i < lines.length - 1 && ' '}
        </span>
      ))}
    </Tag>
  )
}
