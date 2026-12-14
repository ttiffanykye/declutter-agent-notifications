export const notificationOptions = [
  {
    id: '1',
    name: 'Aggregate',
    description: 'One daily entry per agent. Expand it to open each reacted-to message.',
    walkthrough: [
      { target: 'aggregate', text: "Open Jira's reaction summary in Activity." },
      { target: 'agent-jira-1', text: 'Open the first reaction to jump to its original message.' },
      { target: 'agent-mention-jira', text: "Open Jira's @mention to see the launch decision that still needs attention." },
      { target: 'next', text: 'Choose 2 Suppress above to compare the same activity without reaction notifications.' },
    ],
  },
  {
    id: '2',
    name: 'Suppress',
    description: 'Agent reactions stay in conversations, but do not create Activity notifications.',
    walkthrough: [
      { target: 'agent-mention-jira', text: "Open Jira's @mention. Important agent activity still reaches you." },
      { target: 'a-1', text: "Open Emma's reaction. Human notifications are unchanged." },
      { target: 'next', text: 'Choose 3 Differentiate above to find all agent notifications in a separate section.' },
    ],
  },
  {
    id: '3',
    name: 'Differentiate',
    description: 'All agent notifications appear in a quiet section, without unread dots or badge counts.',
    walkthrough: [
      { target: 'quiet', text: 'Expand Agent notifications at the bottom of Activity.' },
      { target: 'agent-jira-1', text: 'Open the first agent reaction. Notice that the Activity unread count does not change.' },
      { target: 'agent-mention-jira', text: "Open Jira's @mention in Agent notifications. Agent @mentions remain actionable in the same quiet section." },
      { target: 'complete', text: 'Walkthrough complete. Compare another option, or select Reset demo to replay the arrows.' },
    ],
  },
]

export const aggregationOptions = [
  {
    id: 'per-agent',
    name: 'Per agent',
    description: 'One daily summary per agent across conversations. Expand it to open each reacted-to message.',
  },
  {
    id: 'per-conversation',
    name: 'Per conversation',
    description: 'Combine an agent’s reactions to multiple messages in the same conversation.',
  },
]

export function getAggregationFeed(events, scope, agentIds) {
  const primary = []
  const groups = new Map()

  for (const event of events) {
    if (event.type !== 'reaction' || !agentIds.has(event.actorId)) {
      primary.push(event)
      continue
    }

    const day = event.time.replace(/\s+\d{1,2}:\d{2} [AP]M$/, '')
    const conversation = scope === 'per-conversation' ? `:${event.chatId}` : ''
    const key = `${event.actorId}${conversation}:${day}`
    let group = groups.get(key)
    if (!group) {
      group = {
        ...event,
        id: `aggregate:${key}`,
        aggregationScope: scope,
        members: [],
        unread: false,
      }
      groups.set(key, group)
      primary.push(group)
    }
    group.members.push(event)
    group.unread ||= event.unread
  }

  const notifications = scope === 'per-conversation'
    ? primary.flatMap((event) => (
      event.members?.length === 1 ? event.members : [event]
    ))
    : primary

  return {
    primary: notifications,
    quiet: [],
    suppressed: [],
    unreadCount: notifications.filter((event) => event.unread).length,
  }
}

export function getActivityFeed(events, option, agentIds) {
  const primary = []
  const quiet = []
  const suppressed = []
  const groups = new Map()

  for (const event of events) {
    const isAgent = agentIds.has(event.actorId)
    const agentReaction = event.type === 'reaction' && isAgent
    if (option === '3' && isAgent) {
      quiet.push(event)
    } else if (!agentReaction) {
      primary.push(event)
    } else if (option === '2') {
      suppressed.push(event)
    } else {
      const day = event.time.replace(/\s+\d{1,2}:\d{2} [AP]M$/, '')
      const key = `${event.actorId}:${day}`
      let group = groups.get(key)
      if (!group) {
        group = { ...event, id: `aggregate:${key}`, members: [], unread: false }
        groups.set(key, group)
        primary.push(group)
      }
      group.members.push(event)
      group.unread ||= event.unread
    }
  }

  return {
    primary,
    quiet,
    suppressed,
    unreadCount: primary.filter((event) => event.unread).length,
  }
}
