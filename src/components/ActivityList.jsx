import { useState } from 'react'
import {
  contacts,
  messagesByContact,
  channelPostsByContact,
} from '../data'
import { Avatar, ChevronDown, DemoArrow } from './common'
import './ActivityList.css'

function flattenText(text) {
  if (!text) return ''
  if (typeof text === 'string') return text
  return text
    .map((part) => (typeof part === 'string' ? part : part?.name || ''))
    .join('')
}

function snippet(text, max = 140) {
  const s = flattenText(text).replace(/\s+/g, ' ').trim()
  return s.length > max ? s.slice(0, max - 1) + '…' : s
}

// Resolve an event into the pieces ActivityList needs to render it:
//   actor, actionLabel (bold sentence), contentPreview, locationLabel
function resolveEvent(event) {
  const actor = contacts.find((c) => c.id === event.actorId)
  const chat = contacts.find((c) => c.id === event.chatId)
  if (!actor || !chat) return null

  const isChannel = !!chat.isChannel
  const posts = isChannel ? channelPostsByContact[event.chatId] || [] : null
  const post = event.postId ? posts?.find((p) => p.id === event.postId) : null
  const reply = post && event.replyId ? post.replies?.find((r) => r.id === event.replyId) : null

  const chatMessages = !isChannel ? messagesByContact[event.chatId] || [] : null
  const anchorMessage = chatMessages?.find((m) => m.id === event.messageId)

  let actionLabel
  let contentPreview
  const locationLabel = isChannel
    ? post?.subject
      ? `${chat.name} · ${post.subject}`
      : chat.name
    : chat.name

  if (event.type === 'reaction') {
    actionLabel = `reacted ${event.emoji} to your message`
    contentPreview = snippet(anchorMessage?.text || post?.text || '')
  } else if (event.type === 'reply') {
    actionLabel = 'replied to your post'
    contentPreview = snippet(reply?.text || '')
  } else if (event.type === 'mention') {
    actionLabel = `mentioned you in ${chat.isGroup || chat.isChannel ? chat.name : 'a chat'}`
    contentPreview = snippet(anchorMessage?.text || '')
  }

  return { actor, chat, actionLabel, contentPreview, locationLabel }
}

function ReactionBadge({ emoji }) {
  return <span className="activity-badge activity-badge-emoji">{emoji}</span>
}

function ReplyBadge() {
  return (
    <span className="activity-badge activity-badge-reply" aria-hidden="true">
      <svg width="10" height="10" viewBox="0 0 16 16" fill="currentColor">
        <path d="M7.78 2.22a.75.75 0 0 1 0 1.06L5.31 5.75H9.5a4.5 4.5 0 0 1 0 9h-1a.75.75 0 0 1 0-1.5h1a3 3 0 0 0 0-6H5.31l2.47 2.47a.75.75 0 1 1-1.06 1.06l-3.75-3.75a.75.75 0 0 1 0-1.06l3.75-3.75a.75.75 0 0 1 1.06 0z"/>
      </svg>
    </span>
  )
}

function MentionBadge() {
  return <span className="activity-badge activity-badge-mention" aria-hidden="true">@</span>
}

// Filter pills. Single-select — clicking the active pill deselects, so
// the default view (no pill active) shows the full feed.
const FILTERS = [
  { id: 'unread', label: 'Unread', match: (e) => e.unread },
  { id: 'mention', label: '@Mentions', match: (e) => e.type === 'mention' },
  { id: 'tag-mention', label: 'Tag Mentions', match: (e) => e.type === 'tag-mention' },
]

function ActivityItem({ event, activeEventId, onSelectEvent, quiet = false, showDemoArrow = false }) {
  const resolved = resolveEvent(event)
  if (!resolved) return null
  const { actor, actionLabel, contentPreview, locationLabel } = resolved
  const isSelected = event.id === activeEventId
  const isUnread = !quiet && event.unread

  return (
    <button
      type="button"
      className={`activity-item${isSelected ? ' activity-item-selected' : ''}${isUnread ? ' activity-item-unread' : ''}${quiet ? ' activity-item-quiet' : ''}${showDemoArrow ? ' activity-demo-target' : ''}`}
      onClick={() => onSelectEvent(event)}
      aria-current={isSelected ? 'true' : undefined}
    >
      <div className="activity-avatar-wrap">
        <Avatar contact={actor} size={32} />
        {event.type === 'reaction' && <ReactionBadge emoji={event.emoji} />}
        {event.type === 'reply' && <ReplyBadge />}
        {event.type === 'mention' && <MentionBadge />}
      </div>
      <div className="activity-body">
        <div className="activity-title">
          <span className="activity-actor">{actor.name}</span>{' '}
          <span className="activity-action">{actionLabel}</span>
        </div>
        {contentPreview && <div className="activity-preview">{contentPreview}</div>}
        <div className="activity-meta">
          <span className="activity-location">{locationLabel}</span>
          <span className="activity-meta-sep">·</span>
          <span className="activity-time">{event.time}</span>
        </div>
      </div>
      {isUnread && <span className="activity-unread-dot" aria-label="unread" />}
      {showDemoArrow && <span className="activity-demo-hint" aria-hidden="true"><DemoArrow direction="left" /></span>}
    </button>
  )
}

function AggregatedReactions({ event, activeEventId, onSelectEvent, demoTarget, onAdvanceDemo }) {
  const actor = contacts.find((contact) => contact.id === event.actorId)
  const conversationCount = new Set(event.members.map((member) => member.chatId)).size
  const conversation = contacts.find((contact) => contact.id === event.chatId)
  const showDemoArrow = demoTarget === 'aggregate' && event.actorId === 4
  return (
    <details className="activity-aggregate" onToggle={(e) => {
      if (e.currentTarget.open && showDemoArrow) onAdvanceDemo()
    }}>
      <summary className={`activity-item${event.unread ? ' activity-item-unread' : ''}${showDemoArrow ? ' activity-demo-target' : ''}`}>
        <Avatar contact={actor} size={32} />
        <div className="activity-body">
          <div className="activity-title">
            {actor.name} reacted to {event.members.length} of your messages
            {event.aggregationScope === 'per-conversation' && conversation ? ` in ${conversation.name}` : ''}
          </div>
          <div className="activity-preview">
            {[...new Set(event.members.map((member) => member.emoji))].join(' ')}
            {event.aggregationScope !== 'per-conversation' && ` across ${conversationCount} conversation${conversationCount === 1 ? '' : 's'}`}
          </div>
          <div className="activity-meta">{event.time}</div>
        </div>
        {!showDemoArrow && <span className="activity-expand-icon" aria-hidden="true"><ChevronDown /></span>}
        {showDemoArrow && <span className="activity-demo-hint" aria-hidden="true"><DemoArrow direction="left" /></span>}
        {event.unread && <span className="activity-unread-dot" aria-label="unread" />}
      </summary>
      <div className="activity-aggregate-children">
        {event.members.map((member) => (
          <ActivityItem key={member.id} event={member} activeEventId={activeEventId} onSelectEvent={onSelectEvent} showDemoArrow={demoTarget === member.id} />
        ))}
      </div>
    </details>
  )
}

export default function ActivityList({ feed, option, activeEventId, onSelectEvent, demoTarget, onAdvanceDemo }) {
  const [activeFilter, setActiveFilter] = useState(null)
  const toggleFilter = (id) => setActiveFilter((prev) => (prev === id ? null : id))
  const filter = FILTERS.find((item) => item.id === activeFilter)
  const visible = filter ? feed.primary.filter(filter.match) : feed.primary
  function selectEvent(event) {
    onSelectEvent(event)
    if (demoTarget === event.id) onAdvanceDemo()
  }

  return (
    <aside className="activity-rail">
      <div className="activity-rail-header">
        <div className="activity-rail-title">Activity</div>
      </div>
      <div className="activity-rail-filters">
        {FILTERS.map((f) => {
          const isActive = f.id === activeFilter
          return (
            <button
              key={f.id}
              type="button"
              className={`activity-filter-pill${isActive ? ' activity-filter-pill-active' : ''}`}
              aria-pressed={isActive}
              onClick={() => toggleFilter(f.id)}
            >
              {f.label}
            </button>
          )
        })}
      </div>
      <div className="activity-rail-divider" />
      <div className="activity-rail-list">
        {visible.length === 0 && (
          <div className="activity-rail-empty">
            No {filter ? `${filter.label.toLowerCase()} ` : ''}notifications.
          </div>
        )}
        {visible.map((event) => event.members ? (
          <AggregatedReactions key={event.id} event={event} activeEventId={activeEventId} onSelectEvent={selectEvent} demoTarget={demoTarget} onAdvanceDemo={onAdvanceDemo} />
        ) : (
          <ActivityItem key={event.id} event={event} activeEventId={activeEventId} onSelectEvent={selectEvent} showDemoArrow={demoTarget === event.id} />
        ))}
      </div>
      {option === '3' && !activeFilter && (
          <details className="activity-quiet-section" onToggle={(e) => {
            if (e.currentTarget.open && demoTarget === 'quiet') onAdvanceDemo()
          }}>
            <summary className={demoTarget === 'quiet' ? 'activity-demo-target' : undefined}>
              <strong>Agent notifications <span>{feed.quiet.length}</span></strong>
              {demoTarget === 'quiet' && <span className="activity-demo-hint" aria-hidden="true"><DemoArrow direction="left" /></span>}
            </summary>
            {feed.quiet.map((event) => (
              <ActivityItem key={event.id} event={event} activeEventId={activeEventId} onSelectEvent={selectEvent} quiet showDemoArrow={demoTarget === event.id} />
            ))}
          </details>
      )}
    </aside>
  )
}
