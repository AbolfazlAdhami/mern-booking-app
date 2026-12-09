export default function QueryError({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div role="alert" className="rounded-lg border border-error/30 bg-error/5 p-4 text-error">
      <p>{message}</p>
      {retry && (
        <button type="button" className="mt-2 font-semibold underline" onClick={retry}>
          Try again
        </button>
      )}
    </div>
  );
}
