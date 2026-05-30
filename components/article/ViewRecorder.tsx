"use client";

import * as React from "react";
import { recordArticleViewAction } from "@/lib/supabase/actions";

interface ViewRecorderProps {
  articleId: string;
}

export function ViewRecorder({ articleId }: ViewRecorderProps) {
  React.useEffect(() => {
    if (articleId) {
      recordArticleViewAction(articleId);
    }
  }, [articleId]);

  return null;
}
