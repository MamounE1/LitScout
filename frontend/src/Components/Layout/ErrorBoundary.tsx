import { Component, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { TriangleAlert } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/** Keeps the header and navigation usable if a page throws while rendering. */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error('Page crashed:', error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="page">
        <div className="emptyState">
          <TriangleAlert size={40} />
          <h3>Something went wrong on this page</h3>
          <p>Your library is safe. Try reloading, or head back to Discover.</p>
          <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn btnPrimary" onClick={() => window.location.reload()}>Reload</button>
            <Link to="/" className="btn btnSecondary" onClick={() => this.setState({ error: null })}>Go to Discover</Link>
          </div>
        </div>
      </div>
    );
  }
}
