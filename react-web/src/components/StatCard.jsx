export default function StatCard({ title, value, icon: Icon, iconBg, iconColor, subtitle }) {
  return (
    <div className="stat-card">
      <div>
        <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 4 }}>
          {title}
        </div>
        <div style={{ fontSize: 24, fontWeight: 700 }}>{value}</div>
        {subtitle && (
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
            {subtitle}
          </div>
        )}
      </div>

      {Icon && (
        <div
          className="stat-icon"
          style={{
            backgroundColor: iconBg || 'var(--primary-soft)',
            color: iconColor || 'var(--primary)',
          }}
        >
          <Icon size={22} />
        </div>
      )}
    </div>
  );
}
