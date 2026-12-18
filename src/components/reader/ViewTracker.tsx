"use client";

import { useEffect } from "react";

export default function ViewTracker({ articleId }: { articleId: number }) {
  useEffect(() => {
    const key = `khobor-viewed-${articleId}`;
    try {
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, "1");
    } catch {
      // Storage can be unavailable in privacy modes; tracking is still safe.
    }
    fetch(`/api/articles/${articleId}/view`, {
      method: "POST",
      keepalive: true,
    }).catch(() => {
      // View counting is best-effort.
    });
  }, [articleId]);

  return null;
}
