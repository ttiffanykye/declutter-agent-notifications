import {
  AddSquareRegular,
  AlertFilled,
  AlertRegular,
  CalendarLtrRegular,
  CallRegular,
  ChatFilled,
  ChatRegular,
  CloudRegular,
  MoreHorizontalRegular,
} from '@fluentui/react-icons'
import './NavRail.css'
import { copilotIcon } from '../shared/assets'

const navItems = [
  { id: 'activity', label: 'Activity', icon: AlertRegular, activeIcon: AlertFilled },
  { id: 'chat', label: 'Chat', icon: ChatRegular, activeIcon: ChatFilled },
  { id: 'calendar', label: 'Calendar', icon: CalendarLtrRegular },
  { id: 'calls', label: 'Calls', icon: CallRegular },
  { id: 'onedrive', label: 'OneDrive', icon: CloudRegular, iconClassName: 'app-rail-onedrive-icon' },
  { id: 'copilot', label: 'Copilot', image: copilotIcon },
  { id: 'more', label: 'More', icon: MoreHorizontalRegular },
  { id: 'apps', label: 'Apps', icon: AddSquareRegular },
]

const chatExperienceNavItems = [
  { id: 'calendar', label: 'Calendar', icon: CalendarLtrRegular },
  { id: 'chat', label: 'Chat', icon: ChatRegular, activeIcon: ChatFilled },
  { id: 'calls', label: 'Calls', icon: CallRegular },
  { id: 'onedrive', label: 'OneDrive', icon: CloudRegular, iconClassName: 'app-rail-onedrive-icon' },
  { id: 'activity', label: 'Activity', icon: AlertRegular },
  { id: 'apps', label: 'Apps', icon: AddSquareRegular },
  { id: 'more', label: 'More', icon: MoreHorizontalRegular },
]

export default function NavRail({ activeView = 'chat', onSelectView, activityUnreadCount = 0, chatExperience = false }) {
  const items = chatExperience ? chatExperienceNavItems : navItems
  return (
    <nav className={`app-rail${chatExperience ? ' app-rail-chat-experience' : ''}`} aria-label="Apps">
      {items.map((item) => {
        const selectable = chatExperience ? item.id === 'chat' : item.id === 'chat' || item.id === 'activity'
        const active = selectable && item.id === activeView
        const Icon = active && item.activeIcon ? item.activeIcon : item.icon
        const badge = chatExperience
          ? item.id === 'chat' ? 1 : 0
          : item.id === 'activity' ? activityUnreadCount : item.id === 'chat' ? 5 : 0

        return (
          selectable ? (
            <button
              key={item.id}
              type="button"
              className={`app-rail-tab${active ? ' active' : ''}`}
              onClick={() => onSelectView?.(item.id)}
              aria-label={item.label}
              aria-pressed={active}
            >
              {active && <span className="app-rail-active-bar" />}
              {badge > 0 && <span className="app-rail-badge">{badge > 99 ? '99+' : badge}</span>}
              <span className={`app-rail-icon${badge ? ' has-badge' : ''}${item.iconClassName ? ` ${item.iconClassName}` : ''}`}>
                {item.image ? <img src={item.image} alt="" className="app-rail-copilot-icon" /> : <Icon />}
              </span>
              <span className="app-rail-label">{item.label}</span>
            </button>
          ) : chatExperience ? (
            <div key={item.id} className="app-rail-tab" aria-label={item.label} title={item.label}>
              <span className={`app-rail-icon${item.iconClassName ? ` ${item.iconClassName}` : ''}`}>
                {item.image ? <img src={item.image} alt="" className="app-rail-copilot-icon" /> : <Icon />}
              </span>
            </div>
          ) : (
            <button key={item.id} type="button" className="app-rail-tab" aria-label={item.label}>
              <span className={`app-rail-icon${item.iconClassName ? ` ${item.iconClassName}` : ''}`}>
                {item.image ? <img src={item.image} alt="" className="app-rail-copilot-icon" /> : <Icon />}
              </span>
              <span className="app-rail-label">{item.label}</span>
            </button>
          )
        )
      })}
    </nav>
  )
}
