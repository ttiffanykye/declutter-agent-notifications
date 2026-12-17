import { useState, useCallback, useEffect } from 'react'
import { agentSessions as initialSessions, activityEvents as seedActivityEvents, contacts } from './data'
import { getActivityFeed, getAggregationFeed, aggregationOptions, notificationOptions } from './shared/activityNotifications'
import NavRail from './components/NavRail'
import ChatList from './components/ChatList'
import ChatView from './components/ChatView'
import ActivityList from './components/ActivityList'
import TitleBar from './components/TitleBar'
import { DemoArrow } from './components/common'
import './App.css'

const agentIds = new Set(contacts.filter((contact) => contact.isAgent).map((contact) => contact.id))

function TeamsPrototype({ option, aggregationScope, demoTarget, onAdvanceDemo, initialView = 'activity', chatExperience = false }) {
  const [activeView, setActiveView] = useState(initialView)
  const [activeChatId, setActiveChatId] = useState(23)
  const [readChatIds, setReadChatIds] = useState(() => new Set([23]))
  const [sessions, setSessions] = useState(initialSessions)
  const [dynamicSessionMessages, setDynamicSessionMessages] = useState({})
  // Activity feed: persist which events the user has opened so unread decorations clear.
  const [activityEvents, setActivityEvents] = useState(seedActivityEvents)
  const [activeActivityId, setActiveActivityId] = useState(null)
  // When navigating to a chat, optionally tell ChatView to open a specific
  // session (sessions rail), open a specific channel thread, or flash a
  // specific message so the user can see where a notification landed.
  const [navIntent, setNavIntent] = useState(null)
  const selectChat = useCallback((chatId) => {
    setActiveChatId(chatId)
    setReadChatIds(prev => (prev.has(chatId) ? prev : new Set(prev).add(chatId)))
  }, [])

  const navigateToChat = useCallback((chatId, { showSessions, sessionId } = {}) => {
    selectChat(chatId)
    if (showSessions) setNavIntent({ chatId, sessionId: sessionId || null })
  }, [selectChat])

  const clearNavIntent = useCallback(() => setNavIntent(null), [])

  const addSession = useCallback((agentId, session, messages) => {
    setSessions(prev => ({
      ...prev,
      [agentId]: [session, ...(prev[agentId] || [])],
    }))
    if (messages) {
      setDynamicSessionMessages(prev => ({ ...prev, [session.id]: messages }))
    }
  }, [])

  const updateSession = useCallback((agentId, sessionId, updates) => {
    setSessions(prev => ({
      ...prev,
      [agentId]: (prev[agentId] || []).map(s =>
        s.id === sessionId ? { ...s, ...updates } : s
      ),
    }))
  }, [])

  const updateSessionMessages = useCallback((sessionId, messages) => {
    setDynamicSessionMessages(prev => ({ ...prev, [sessionId]: messages }))
  }, [])

  const selectActivity = useCallback((event) => {
    setActiveActivityId(event.id)
    setActivityEvents(prev =>
      prev.map(e => (e.id === event.id && e.unread ? { ...e, unread: false } : e))
    )
    setActiveChatId(event.chatId)
    setReadChatIds(prev => (prev.has(event.chatId) ? prev : new Set(prev).add(event.chatId)))
    setNavIntent({
      chatId: event.chatId,
      channelThreadPostId: event.postId || null,
      highlightMessageId: event.messageId || null,
    })
  }, [])

  const feed = aggregationScope
    ? getAggregationFeed(activityEvents, aggregationScope, agentIds)
    : getActivityFeed(activityEvents, option, agentIds)

  return (
    <div className="app">
      <TitleBar />
      <div className="app-body">
        <NavRail
          activeView={activeView}
          onSelectView={setActiveView}
          activityUnreadCount={feed.unreadCount}
          chatExperience={chatExperience}
        />
        {activeView === 'activity' ? (
          <ActivityList
            feed={feed}
            option={option}
            activeEventId={activeActivityId}
            onSelectEvent={selectActivity}
            demoTarget={demoTarget}
            onAdvanceDemo={onAdvanceDemo}
          />
        ) : (
          <ChatList
            activeChatId={activeChatId}
            onSelectChat={selectChat}
            readChatIds={readChatIds}
            chatExperience={chatExperience}
          />
        )}
        <ChatView
          activeChatId={activeChatId}
          onSelectChat={navigateToChat}
          sessions={sessions}
          addSession={addSession}
          updateSession={updateSession}
          updateSessionMessages={updateSessionMessages}
          dynamicSessionMessages={dynamicSessionMessages}
          navIntent={navIntent}
          clearNavIntent={clearNavIntent}
        />
      </div>
    </div>
  )
}

function optionFromUrl() {
  const value = new URLSearchParams(window.location.search).get('option')
  return notificationOptions.some((option) => option.id === value) ? value : '1'
}

function PolicyPrototype() {
  const [option, setOption] = useState(optionFromUrl)
  const [reset, setReset] = useState(0)
  const [demoStep, setDemoStep] = useState(0)
  const selected = notificationOptions.find((item) => item.id === option)
  const guidance = selected.walkthrough[demoStep]
  const nextOption = option === '1' ? '2' : '3'
  const advanceDemo = useCallback(() => setDemoStep((step) => step + 1), [])
  const previewFeed = getActivityFeed(seedActivityEvents, option, agentIds)
  const summaries = previewFeed.primary.filter((event) => event.members)

  useEffect(() => {
    const onPopState = () => {
      setOption(optionFromUrl())
      setReset((value) => value + 1)
      setDemoStep(0)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  function selectOption(id) {
    if (id === option) return
    const url = new URL(window.location.href)
    url.searchParams.set('option', id)
    window.history.pushState(null, '', url)
    setOption(id)
    setDemoStep(0)
  }

  return (
    <div className="prototype">
      <header className="prototype-toolbar" aria-label="Prototype controls">
        <div className="prototype-heading">
          <span className="prototype-eyebrow">INTERACTIVE PROTOTYPE</span>
          <strong>Declutter agent notifications</strong>
        </div>
        <div className="prototype-options" role="group" aria-label="Notification treatment">
          {notificationOptions.map((item) => (
            <button key={item.id} type="button" aria-pressed={option === item.id} onClick={() => selectOption(item.id)}>
              <span>{item.id}</span> {item.name}
              {guidance.target === 'next' && item.id === nextOption && (
                <span className="prototype-option-hint" aria-hidden="true"><DemoArrow direction="down" /></span>
              )}
            </button>
          ))}
        </div>
        <button className="prototype-reset" type="button" onClick={() => {
          setReset((value) => value + 1)
          setDemoStep(0)
        }}>Reset demo</button>
        <a className="prototype-switch" href="?prototype=aggregation&option=per-agent">Aggregation-only prototype</a>
        <a className="prototype-switch" href="?prototype=chat">Chat experience prototype</a>
      </header>
      <div className="prototype-description" role="status">
        <strong>{selected.name}</strong>
        <span>{selected.description}</span>
        <span className="prototype-invariant">Human activity + agent @mentions preserved</span>
        <span className="prototype-comparison">
          {option === '1' && `${summaries.reduce((count, event) => count + event.members.length, 0)} agent reactions become ${summaries.length} daily summaries. Open a summary to review each message.`}
          {option === '2' && `${previewFeed.suppressed.length} agent reactions did not create notifications. The reactions remain in their conversations.`}
          {option === '3' && `${previewFeed.quiet.length} agent notifications, including reactions and @mentions, are kept in Agent notifications, without unread dots or badge counts.`}
        </span>
        <span className="prototype-guidance">
          <strong>{guidance.target === 'complete' ? 'Done' : `Step ${demoStep + 1} of ${selected.walkthrough.length}`}</strong>
          {' '}{guidance.text}
        </span>
      </div>
      <details className="prototype-overview">
        <summary>About this prototype</summary>
        <p>Frequent agent reactions can overwhelm Activity and bury the notifications that need your attention.</p>
        <p>Compare aggregation, suppression, and differentiated handling during the Northwind launch. Human activity and agent @mentions remain visible and actionable.</p>
        <p>Nothing is removed from conversations and agent activity is not restricted. Switching options resets the same starting scenario.</p>
      </details>
      <TeamsPrototype key={`${option}:${reset}`} option={option} demoTarget={guidance.target} onAdvanceDemo={advanceDemo} />
    </div>
  )
}

function aggregationOptionFromUrl() {
  const value = new URLSearchParams(window.location.search).get('option')
  return aggregationOptions.some((option) => option.id === value) ? value : 'per-agent'
}

function AggregationPrototype() {
  const [option, setOption] = useState(aggregationOptionFromUrl)
  const [reset, setReset] = useState(0)
  const selected = aggregationOptions.find((item) => item.id === option)
  const feed = getAggregationFeed(seedActivityEvents, option, agentIds)
  const groupedReactions = feed.primary.filter((event) => event.members)
  const reactionCount = seedActivityEvents.filter((event) =>
    event.type === 'reaction' && agentIds.has(event.actorId)).length
  const groupedReactionCount = groupedReactions.reduce(
    (count, event) => count + event.members.length,
    0,
  )
  const reactionNotificationCount = feed.primary.filter((event) =>
    event.type === 'reaction' && agentIds.has(event.actorId)).length

  useEffect(() => {
    const onPopState = () => {
      setOption(aggregationOptionFromUrl())
      setReset((value) => value + 1)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  function selectOption(id) {
    if (id === option) return
    const url = new URL(window.location.href)
    url.searchParams.set('prototype', 'aggregation')
    url.searchParams.set('option', id)
    window.history.pushState(null, '', url)
    setOption(id)
  }

  return (
    <div className="prototype">
      <header className="prototype-toolbar" aria-label="Prototype controls">
        <div className="prototype-heading">
          <span className="prototype-eyebrow">AGGREGATION PROTOTYPE</span>
          <strong>Agent reaction summaries</strong>
        </div>
        <div className="prototype-options" role="group" aria-label="Aggregation scope">
          {aggregationOptions.map((item) => (
            <button key={item.id} type="button" aria-pressed={option === item.id} onClick={() => selectOption(item.id)}>
              {item.name}
            </button>
          ))}
        </div>
        <button className="prototype-reset" type="button" onClick={() => setReset((value) => value + 1)}>Reset demo</button>
        <a className="prototype-switch" href="?option=1">Full notification comparison</a>
        <a className="prototype-switch" href="?prototype=chat">Chat experience prototype</a>
      </header>
      <div className="prototype-description" role="status">
        <strong>{selected.name}</strong>
        <span>{selected.description}</span>
        <span className="prototype-invariant">Human activity and agent @mentions stay unchanged</span>
        <span className="prototype-comparison">
          {option === 'per-agent'
            ? `${reactionCount} agent reactions become ${groupedReactions.length} daily summaries across conversations.`
            : `${groupedReactionCount} reactions combine into ${groupedReactions.length} conversation summaries; ${reactionNotificationCount - groupedReactions.length} one-off reactions stay individual.`}
        </span>
      </div>
      <details className="prototype-overview">
        <summary>About this prototype</summary>
        <p>Compare two ways to group agent reactions while keeping every original message and human notification available.</p>
        <p>Per agent groups reactions across conversations into one daily summary. Per conversation combines only multiple reactions in the same conversation; one-off reactions remain individual.</p>
        <p>Expand a summary, then select a reaction to jump to its message. Switching options or selecting Reset demo restores the starting scenario.</p>
      </details>
      <TeamsPrototype key={`${option}:${reset}`} option="aggregation" aggregationScope={option} />
    </div>
  )
}

function ChatExperiencePrototype() {
  return (
    <div className="prototype">
      <header className="prototype-toolbar" aria-label="Prototype controls">
        <div className="prototype-heading">
          <span className="prototype-eyebrow">CHAT EXPERIENCE PROTOTYPE</span>
          <strong>Chat navigation and notification filters</strong>
        </div>
        <a className="prototype-switch" href="?prototype=aggregation&option=per-agent">Aggregation prototype</a>
        <a className="prototype-switch" href="?option=1">Full notification comparison</a>
      </header>
      <TeamsPrototype
        key="chat-experience"
        option="chat"
        initialView="chat"
        chatExperience
      />
    </div>
  )
}

export default function App() {
  const prototype = new URLSearchParams(window.location.search).get('prototype')
  if (prototype === 'chat') return <ChatExperiencePrototype />
  if (prototype === 'aggregation') return <AggregationPrototype />
  return <PolicyPrototype />
}
