export function Problem({ text, retry }: { text: string; retry?: () => void }) {
  return (
    <div className="problem" role="alert">
      <p>{text}</p>
      {retry && <button className="button quiet" onClick={retry}>Try again</button>}
    </div>
  );
}

export const Loading = ({ what }: { what: string }) => <p className="loading" role="status">Loading {what}</p>;
