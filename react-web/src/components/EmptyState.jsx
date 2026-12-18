import { Inbox } from 'lucide-react';

export default function EmptyState({
  title = 'No records found',
  description = 'Try adjusting your search or add a new item.',
  action,
}) {
  return (
    <div className="center-state">
      <Inbox size={36} strokeWidth={1.5} />
      <div style={{ fontWeight: 600, color: 'var(--text)', fontSize: 16 }}>
        {title}
      </div>
      <p style={{ fontSize: 14, maxWidth: 340 }}>{description}</p>
      {action && <div style={{ marginTop: 8 }}>{action}</div>}
    </div>
  );
}
