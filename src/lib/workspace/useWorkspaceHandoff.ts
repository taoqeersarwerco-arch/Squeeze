'use client';

import { useEffect, useRef } from 'react';
import {
  consumeWorkspaceHandoff,
  type WorkspaceHandoffKind,
} from './file-handoff';

/**
 * Picks up any files passed from the homepage smart drop router once on mount.
 */
export function useWorkspaceHandoff(
  kind: WorkspaceHandoffKind,
  onFiles: (files: File[]) => void
) {
  const cbRef = useRef(onFiles);

  useEffect(() => {
    cbRef.current = onFiles;
  });

  useEffect(() => {
    let cancelled = false;
    consumeWorkspaceHandoff(kind).then((files) => {
      if (!cancelled && files && files.length > 0) {
        cbRef.current(files);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [kind]);
}
