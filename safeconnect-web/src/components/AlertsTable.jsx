export default function AlertsTable({ alerts }) {
  return (
    <table width="100%" border="1" cellPadding="10">
      <thead>
        <tr>
          <th>ID</th>
          <th>Type</th>
          <th>Description</th>
          <th>Status</th>
          <th>Confidence</th>
        </tr>
      </thead>
      <tbody>
        {alerts.map(alert => (
          <tr key={alert.id}>
            <td>{alert.id}</td>
            <td>{alert.type}</td>
            <td>{alert.description}</td>
            <td>{alert.status}</td>
            <td>{alert.confidence}%</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}