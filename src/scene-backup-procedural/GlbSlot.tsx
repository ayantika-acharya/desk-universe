import { Component, Suspense, useEffect, useState, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';

interface GlbErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

class GlbErrorBoundary extends Component<GlbErrorBoundaryProps, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

function LoadedGlb({ url, scale = 1 }: { url: string; scale?: number }) {
  const { scene } = useGLTF(url);
  useEffect(() => {
    scene.traverse((obj) => {
      if ((obj as { isMesh?: boolean }).isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
  }, [scene]);
  return <primitive object={scene} scale={scale} />;
}

/**
 * Drop any Blender/CC0 .glb model into public/models/<name>.glb and pass its
 * path here to automatically upgrade the slot; falls back silently to the
 * high-detail procedural PBR model when no .glb exists yet.
 */
export function GlbSlot({
  url,
  scale = 1,
  fallback
}: {
  url: string;
  scale?: number;
  fallback: ReactNode;
}) {
  const [exists, setExists] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(url, { method: 'HEAD' })
      .then((res) => {
        if (active && res.ok) setExists(true);
      })
      .catch(() => {
        // Silently stay on procedural PBR fallback
      });
    return () => {
      active = false;
    };
  }, [url]);

  if (!exists) return <>{fallback}</>;

  return (
    <GlbErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <LoadedGlb url={url} scale={scale} />
      </Suspense>
    </GlbErrorBoundary>
  );
}
