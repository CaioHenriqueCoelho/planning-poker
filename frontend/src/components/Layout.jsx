import Sidebar from './Sidebar.jsx';

export default function Layout({ children }) {
  return (
    <div style={S.shell}>
      <Sidebar />
      <main style={S.content}>
        {children}
      </main>
    </div>
  );
}

const S = {
  shell: {
    display: 'flex',
    minHeight: '100vh',
    background: 'var(--bg)',
  },
  content: {
    flex: 1,
    marginLeft: 240,        // sidebar width on desktop
    minHeight: '100vh',
    // on mobile the sidebar overlays, so no margin needed — handled via media query in index.css
  },
};
