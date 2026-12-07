import { Link } from 'react-router-dom';
import { BookX } from 'lucide-react';
import { useDocumentTitle } from '../hooks';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');
  return (
    <div className="page">
      <div className="emptyState">
        <BookX size={44} />
        <h3>This page wandered off the shelf</h3>
        <p>The link may be broken, or the page may have moved.</p>
        <Link to="/" className="btn btnPrimary">Back to Discover</Link>
      </div>
    </div>
  );
}
