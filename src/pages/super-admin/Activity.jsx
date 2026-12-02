import { useState } from 'react'
import { ScrollText, ShieldCheck, Trash2 } from 'lucide-react'
import { useApp } from '../../context/AppContext.jsx'
import {
  Button,
  DataTable,
  PageHeading,
  Select,
  useDateFilter,
} from '../../components/common/UI.jsx'
import { dateLabel, inRange } from '../../utils/format.js'

export default function Activity() {
  const { data, mutate, confirm } = useApp()
  const { range, control } = useDateFilter('All time')
  const [type, setType] = useState('All activity')
  return (
    <>
      <PageHeading
        eyebrow="A CLEAR RECORD OF WHAT CHANGED"
        title="System activity logs"
        description="Local demo events that help you follow your workspace’s story."
      >
        <Button
          variant="secondary"
          icon={Trash2}
          onClick={async () => {
            if (
              await confirm({
                title: 'Clear the demo activity log?',
                message: 'This removes all local demo activity entries from this browser.',
                danger: false,
              })
            )
              mutate((d) => ({ ...d, activity: [] }), 'Demo activity log cleared')
          }}
        >
          Clear demo logs
        </Button>
      </PageHeading>
      <div className="info-banner">
        <ShieldCheck size={18} />
        <span>This is a browser-local activity feed, not a production audit or security log.</span>
      </div>
      <DataTable
        title="Activity feed"
        rows={data.activity.filter(
          (a) => inRange(a.date, range) && (type === 'All activity' || a.type === type),
        )}
        columns={[
          {
            key: 'id',
            label: 'Event ID',
            render: (a) => (
              <span className="inline-icon">
                <ScrollText size={15} />
                {a.id}
              </span>
            ),
          },
          { key: 'title', label: 'Event' },
          { key: 'detail', label: 'Context' },
          { key: 'by', label: 'Performed by' },
          {
            key: 'type',
            label: 'Type',
            render: (a) => <span className="category-badge">{a.type}</span>,
          },
          { key: 'date', label: 'Time', render: (a) => dateLabel(a.date, 'dd MMM yyyy, hh:mm a') },
        ]}
        filename="plabs-activity"
        toolbar={
          <>
            <Select
              label="Activity type"
              value={type}
              onChange={setType}
              options={['All activity', ...new Set(data.activity.map((a) => a.type))]}
            />
            {control}
          </>
        }
      />
    </>
  )
}
