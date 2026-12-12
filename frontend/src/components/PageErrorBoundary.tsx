import { Component, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLocale } from '../context/LocaleContext.js';

class ErrorBoundary extends Component<{
  children: ReactNode;
  fallback: ReactNode;
  locationKey: string;
}, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidUpdate(previous: Readonly<{ locationKey: string }>) {
    if (this.state.failed && previous.locationKey !== this.props.locationKey) {
      this.setState({ failed: false });
    }
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function PageErrorBoundary({ children }: { children: ReactNode }) {
  const { key } = useLocation();
  const { t } = useLocale();
  return <ErrorBoundary locationKey={key} fallback={
    <section className="civic-container civic-workspace">
      <div role="alert">
        <h1>{t('This page could not load', 'हे पान उघडता आले नाही')}</h1>
        <p>{t('Reload to try again.', 'पुन्हा प्रयत्न करण्यासाठी पान रीलोड करा.')}</p>
      </div>
      <div className="civic-actions">
        <button className="civic-button civic-button-primary" type="button" onClick={() => window.location.reload()}>
          {t('Reload page', 'पान रीलोड करा')}
        </button>
        <Link to="/" className="civic-button">{t('Go to home', 'मुखपृष्ठावर जा')}</Link>
      </div>
    </section>
  }>{children}</ErrorBoundary>;
}
