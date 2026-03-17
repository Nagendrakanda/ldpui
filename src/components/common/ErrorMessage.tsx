const ErrorMessage = ({ show, message }: { show: boolean; message: string }) =>
  show ? (
    <div className="invalid-feedback d-block" aria-live="polite">
      {message}
    </div>
  ) : null;
export default ErrorMessage;
