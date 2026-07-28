import AdminRoutes from './AdminRoutes';
import './styles.css';
import './enhancements.css';

/**
 * Mount point for the team workspace.
 *
 * The panel's stylesheet is scoped under .admin-root (see
 * scripts/scope-admin-css.py), so this wrapper is what carries its design
 * tokens and document-level styling. Without it the panel renders unstyled.
 *
 * AppShell supplies AppDataProvider and UIProvider itself, so they are not
 * repeated here.
 */
export default function AdminWorkspace() {
  return (
    <div className="admin-root">
      <AdminRoutes />
    </div>
  );
}
