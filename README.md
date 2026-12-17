# Teams Shell

A high-fidelity static shell of the Microsoft Teams Chat UI, meant as a starting point for prototyping new Teams features. Fork this repo, drop in your idea, and you'll have a realistic-looking Teams surface from day one — so the prototyping work goes into the feature, not the chrome.

## What's inside

### Agent notification comparison

The prototype opens in Activity. Use the controls **above the Teams shell** to compare:

Public prototype: https://ttiffanykye.github.io/declutter-agent-notifications/?option=1

Aggregation-only prototype: https://ttiffanykye.github.io/declutter-agent-notifications/?prototype=aggregation&option=per-agent

Chat experience prototype: https://ttiffanykye.github.io/declutter-agent-notifications/?prototype=chat

The existing GitHub Pages workflow publishes updates pushed to `main`. Pages must use **GitHub Actions** as its build source; the workflow sets Vite's repository-relative asset base automatically.

1. **Aggregate** (`?option=1`) — one expandable daily reaction summary per agent, across conversations. Each child opens its original message; the summary is unread until all its reactions have been opened.
2. **Suppress** (`?option=2`) — agent reactions do not create Activity entries or contribute to the unread badge.
3. **Differentiate** (`?option=3`) — all agent notifications, including reactions, @mentions, and replies, remain individually accessible in a separate, expandable **Agent notifications** section at the bottom of Activity, without unread dots or badge contributions. The main feed contains only human activity.

All three use the same Northwind launch scenario: six reactions from Jira and Claude, two agent @mentions requiring a decision, and the existing human activity. Human notifications and non-reaction agent events are preserved. No conversation messages or reactions are removed, and agent participation is not restricted.

Switching options or selecting **Reset demo** restores the starting scenario, including unread state and conversation changes. The selected option is encoded in the URL for sharing and supports browser Back/Forward. Reopening or reloading a link starts a fresh demo; edits are not saved to a backend.

The aggregation-only prototype compares two ways to group agent reactions:
1. **Per agent** — one daily summary per agent across conversations.
2. **Per conversation** — combine multiple reactions from the same agent in one conversation; one-off reactions stay individual.

The Chat experience prototype explores a redesigned Chat rail and list controls: Recents/Channels slices, a Reactions/@Mentions/Saved/Reminders picker, and a filter menu with Notification from, Unread, DM, Group, Threads, Meetings, Drafts, and Clear all filters.

All demo explanations, comparison metrics, and instructions stay above and outside the Teams interface. **About this prototype** expands in that external area, not inside a Teams menu. The Teams shell contains only conversation content and the proposed interactive notification treatment.

Red arrows guide each option's next click, with step instructions in the external strip. Follow a summary or quiet reaction back to its source, then check an important @mention; Suppress also highlights an unchanged human reaction. Each arrow disappears as its target is used. Option changes and **Reset demo** replay the walkthrough; reduced-motion preferences disable the pulse.

Run the notification-policy checks with `node --test src\shared\activityNotifications.test.js`.

- **Teams chat UI** — title bar, nav rail, chat list, chat view, compose, sessions rail, agents rail, channel-post threads
- **Realistic mock data** — contacts, conversations, agents, sessions, channels and channel posts — populated so the shell looks lived-in out of the box
- **Reactions, @mentions, reply threads, Adaptive Cards** — the message-level patterns partners expect from Teams, ready to wire up
- **Persona-anchored copy** — seeded content reads like a real person's Teams. See [`PERSONA.md`](PERSONA.md) for the character sheet driving message content
- **Component-scoped styling** — each `.jsx` has a sibling `.css`, no Tailwind or CSS-in-JS
- **Design guide** — color tokens, spacing, typography, card patterns, and layout decisions in [`DESIGN_GUIDE.md`](DESIGN_GUIDE.md)
- **Reference assets** — [`images/avatars/`](images/avatars/) holds agent logo/avatar sources used to build the UI (Copilot, Designer, Jira, Claude)

Nothing is wired to a backend. The shell is static on purpose — prototypes stay small, fast, and easy to hand off.

## Quick start

Requires Node 20.19+ (Vite 8 requirement).

```bash
npm install
npm run dev
```

Opens at http://localhost:5173.

### Commands

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | ESLint |

## Project layout

```
teams-shell/
├── CLAUDE.md             Guidance for AI coding assistants working in this repo
├── DESIGN_GUIDE.md       Color tokens, spacing, icons, typography, card patterns
├── PERSONA.md            The fictional user persona driving all seeded copy
├── README.md
├── images/               Reference assets
│   └── avatars/          Agent logo/avatar sources (Copilot, Designer, Jira, Claude)
├── public/avatars/       Static avatar images
└── src/
    ├── App.jsx           Four-panel layout root
    ├── data.js           Barrel re-export of everything in data/
    ├── components/       TitleBar, NavRail, ChatList, ChatView (ChatHeader, Compose),
    │   │                  MessageRow, MessageActions, PromptSuggestions,
    │   │                  SessionsRail, AgentsRail, ChannelThreadRail
    │   └── common/       Shared primitives (Avatar, LinkCard, Icon, IconButton, ...)
    └── data/             Mock contacts, messages, agents, sessions, channel posts,
                          prompt suggestions
```

## Prototyping a feature

1. **Set up the scenario** — edit the mock data in `src/data/` to add a chat, channel post, agent, message thread, or session that fits your feature. All files are re-exported from `src/data.js` — import from there.
2. **Make the current user yours** — update `currentUser` in `src/data/contacts.js` (name, initials, avatar). The default avatar is a generic placeholder at `public/avatars/user.jpg`.
3. **Match the voice** — when adding messages, read [`PERSONA.md`](PERSONA.md) and reuse the listed collaborators, projects, and communication style instead of inventing new ones.
4. **Build or extend a component** in `src/components/` — every component has a scoped `.css` sibling. Reach for primitives in `components/common/` (Avatar, IconButton, Icon library, LinkCard, PrivateDisclaimer) before rolling your own.
5. **Match the visual language** — reference [`DESIGN_GUIDE.md`](DESIGN_GUIDE.md) for colors, spacing, typography, and the Adaptive Cards pattern for agent-sent rich content.
6. **Ship it** — `npm run build` produces a static bundle you can host anywhere.

## Stack

React 19, Vite 8. No routing, no state management library, no backend — deliberately small so the code stays easy to read and modify.
