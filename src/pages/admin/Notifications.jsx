import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, CheckCheck, Plus, Trash2, FileCheck2, Package, CalendarDays } from 'lucide-react'
import { useApp } from '../../context/AppContext.jsx'
import { Button, EmptyState, PageHeading, Select } from '../../components/common/UI.jsx'
import EntityForm from '../../components/forms/EntityForm.jsx'
import { dateLabel, nextId, today } from '../../utils/format.js'

export default function Notifications() {
  const { data, user, mutate, remove } = useApp()
  const navigate = useNavigate()
  const [filter, setFilter] = useState('All notifications')
  const [adding, setAdding] = useState(false)
  const notifications = data.notifications.filter(
    (n) => n.scope === user.role && (filter !== 'Unread only' || !n.read),
  )
  const mark = (id) =>
    mutate((d) => ({
      ...d,
      notifications: d.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }))
  return (
    <>
      <PageHeading
        eyebrow="THE DETAILS THAT DESERVE YOUR ATTENTION"
        title="Notifications"
        description="Useful updates, all in one quiet corner of your workspace."
      >
        <Button
          variant="secondary"
          icon={CheckCheck}
          onClick={() =>
            mutate(
              (d) => ({
                ...d,
                notifications: d.notifications.map((n) =>
                  n.scope === user.role ? { ...n, read: true } : n,
                ),
              }),
              'All notifications marked as read',
            )
          }
        >
          Mark all as read
        </Button>
        <Button icon={Plus} onClick={() => setAdding(true)}>
          Add demo notice
        </Button>
      </PageHeading>
      <section className="card notification-card">
        <div className="card-heading">
          <div>
            <h2>
              Your updates
              <span className="count-pill">
                {data.notifications.filter((n) => n.scope === user.role && !n.read).length} unread
              </span>
            </h2>
            <p>A connected view of what’s happening.</p>
          </div>
          <Select
            label="Notification filter"
            value={filter}
            onChange={setFilter}
            options={['All notifications', 'Unread only']}
          />
        </div>
        {notifications.length ? (
          notifications.map((n) => (
            <article
              className={`notification-item ${n.read ? '' : 'notification-unread'}`}
              key={n.id}
            >
              <span className="notification-type-icon">
                {n.type === 'Reports' ? (
                  <FileCheck2 size={21} />
                ) : n.type === 'Inventory' ? (
                  <Package size={21} />
                ) : n.type === 'Bookings' ? (
                  <CalendarDays size={21} />
                ) : (
                  <Bell size={21} />
                )}
              </span>
              <div>
                <h3>
                  {n.title}
                  {!n.read && <span className="unread-dot" />}
                </h3>
                <p>{n.message}</p>
                <span>
                  {n.type} · {dateLabel(n.date)}
                </span>
                <div className="notification-item-actions">
                  {n.link && (
                    <button
                      className="text-button"
                      onClick={() => {
                        mark(n.id)
                        navigate(n.link)
                      }}
                    >
                      Open workspace
                    </button>
                  )}
                  {!n.read && (
                    <button className="text-button muted" onClick={() => mark(n.id)}>
                      Mark as read
                    </button>
                  )}
                </div>
              </div>
              <button
                className="icon-btn delete-action"
                aria-label={`Delete ${n.title}`}
                onClick={() => remove('notifications', n)}
              >
                <Trash2 size={17} />
              </button>
            </article>
          ))
        ) : (
          <EmptyState
            title="You’re all caught up"
            message="Your next useful update will appear here."
          />
        )}
      </section>
      {adding && (
        <EntityForm
          title="Add a demo notification"
          onClose={() => setAdding(false)}
          fields={[
            { name: 'title', label: 'Title', required: true, full: true },
            { name: 'message', label: 'Message', required: true, type: 'textarea', full: true },
            {
              name: 'type',
              label: 'Category',
              options: ['General', 'Reports', 'Bookings', 'Inventory', 'Platform'],
            },
          ]}
          onSave={(record) => {
            mutate(
              (d) => ({
                ...d,
                notifications: [
                  {
                    ...record,
                    id: nextId('NTF', d.notifications),
                    date: today(),
                    read: false,
                    scope: user.role,
                    link: '',
                  },
                  ...d.notifications,
                ],
              }),
              'Demo notice added',
            )
            setAdding(false)
          }}
        />
      )}
    </>
  )
}
