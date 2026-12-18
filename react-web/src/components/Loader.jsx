export default function Loader({ message = 'Loading data...' }) {
  return (
    <div className="center-state">
      <div className="spinner" />
      <p style={{ fontSize: 14 }}>{message}</p>
    </div>
  );
}
