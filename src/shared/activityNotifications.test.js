import { test } from 'node:test'
import assert from 'node:assert/strict'
import { getActivityFeed, getAggregationFeed } from './activityNotifications.js'
import { activityEvents } from '../data/activityEvents.js'
import { messagesByContact } from '../data/messages.js'

const agentIds = new Set([2, 4])

test('every demo notification points to its real message and conversation reaction', () => {
  for (const event of activityEvents.filter((item) => agentIds.has(item.actorId))) {
    const message = messagesByContact[event.chatId].find((item) => item.id === event.messageId)
    assert.ok(message, `Missing source for ${event.id}`)
    if (event.type === 'reaction') {
      assert.equal(message.senderId, 'me')
      assert.ok(message.reactions.some((reaction) => reaction.emoji === event.emoji))
    } else {
      assert.equal(message.senderId, event.actorId)
    }
  }
})

test('aggregates across conversations without losing source events or mutating input', () => {
  const original = JSON.stringify(activityEvents)
  const feed = getActivityFeed(activityEvents, '1', agentIds)
  const groups = feed.primary.filter((event) => event.members)
  assert.equal(feed.primary.length, 14)
  assert.equal(feed.unreadCount, 8)
  assert.equal(groups.length, 2)
  for (const group of groups) {
    assert.equal(group.members.length, 3)
    assert.equal(new Set(group.members.map((event) => event.chatId)).size, 2)
  }
  assert.equal(JSON.stringify(activityEvents), original)
})

test('per-agent aggregation keeps one daily summary across conversations', () => {
  const feed = getAggregationFeed(activityEvents, 'per-agent', agentIds)
  const groups = feed.primary.filter((event) => event.members)

  assert.equal(groups.length, 2)
  assert.ok(groups.every((group) => group.members.length === 3))
  assert.ok(groups.every((group) => new Set(group.members.map((member) => member.chatId)).size === 2))
})

test('aggregates multiple agent reactions per conversation and keeps single reactions individual', () => {
  const original = JSON.stringify(activityEvents)
  const feed = getAggregationFeed(activityEvents, 'per-conversation', agentIds)
  const groups = feed.primary.filter((event) => event.members)
  const individualAgentReactions = feed.primary.filter((event) =>
    !event.members && event.type === 'reaction' && agentIds.has(event.actorId))

  assert.equal(groups.length, 2)
  assert.ok(groups.every((group) => group.members.length === 2))
  assert.ok(groups.every((group) => group.chatId === 23))
  assert.equal(individualAgentReactions.length, 2)
  assert.deepEqual(
    individualAgentReactions.map((event) => event.chatId).sort(),
    [2, 4],
  )
  assert.equal(
    feed.primary.flatMap((event) => event.members || [event]).length,
    activityEvents.length,
  )
  assert.equal(JSON.stringify(activityEvents), original)
})

test('suppresses only agent reactions and preserves all other activity', () => {
  const feed = getActivityFeed(activityEvents, '2', agentIds)
  assert.equal(feed.suppressed.length, 6)
  assert.equal(feed.primary.length, 12)
  assert.equal(feed.unreadCount, 6)
  assert.deepEqual(feed.primary, activityEvents.filter((event) =>
    event.type !== 'reaction' || !agentIds.has(event.actorId)))
  const reply = { id: 'agent-reply', actorId: 4, type: 'reply', unread: true }
  assert.deepEqual(getActivityFeed([reply], '2', agentIds).primary, [reply])
})

test('differentiates all agent notifications without dropping them or counting them as unread', () => {
  const feed = getActivityFeed(activityEvents, '3', agentIds)
  assert.equal(feed.quiet.length, 8)
  assert.equal(feed.primary.length + feed.quiet.length, activityEvents.length)
  assert.equal(feed.unreadCount, 4)
  assert.deepEqual(feed.quiet, activityEvents.filter((event) => agentIds.has(event.actorId)))
  assert.deepEqual(feed.primary, activityEvents.filter((event) => !agentIds.has(event.actorId)))
  assert.deepEqual(feed.suppressed, [])
})

test('separates agent replies as well as reactions and mentions, regardless of read state', () => {
  const events = [
    { id: 'agent-reply', actorId: 4, type: 'reply', unread: true },
    { id: 'human-mention', actorId: 3, type: 'mention', unread: true },
    { id: 'agent-read-mention', actorId: 2, type: 'mention', unread: false },
  ]
  const feed = getActivityFeed(events, '3', agentIds)
  assert.deepEqual(feed.quiet, [events[0], events[2]])
  assert.deepEqual(feed.primary, [events[1]])
  assert.equal(feed.unreadCount, 1)
})

test('keeps daily buckets separate and clears a summary only after every member is read', () => {
  const events = [
    { id: 'r1', actorId: 4, type: 'reaction', time: 'Today 2:00 PM', unread: false },
    { id: 'r2', actorId: 4, type: 'reaction', time: 'Today 1:00 PM', unread: true },
    { id: 'r3', actorId: 4, type: 'reaction', time: 'Yesterday 1:00 PM', unread: true },
  ]
  const feed = getActivityFeed(events, '1', agentIds)
  assert.equal(feed.primary.length, 2)
  assert.equal(feed.primary[0].members.length, 2)
  assert.equal(feed.unreadCount, 2)
  const read = events.map((event) => ({ ...event, unread: false }))
  assert.equal(getActivityFeed(read, '1', agentIds).unreadCount, 0)
  assert.deepEqual(getActivityFeed([], '3', agentIds), {
    primary: [], quiet: [], suppressed: [], unreadCount: 0,
  })
})
