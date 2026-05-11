'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, Save, X, Check } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';

interface FlightNoteEditorProps {
  flightId: string;
  initialNote: string;
  onSave: (id: string, note: string) => void;
}

const MAX_CHARS = 200;

export function FlightNoteEditor({ flightId, initialNote, onSave }: FlightNoteEditorProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [note, setNote] = useState(initialNote);
  const [isSaving, setIsSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Sync initialNote prop changes
  useEffect(() => {
    if (!isEditing) {
      setNote(initialNote);
    }
  }, [initialNote, isEditing]);

  // Auto-focus textarea when editing starts
  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus();
      // Place cursor at end
      const len = textareaRef.current.value.length;
      textareaRef.current.setSelectionRange(len, len);
    }
  }, [isEditing]);

  // Cleanup debounce timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const performSave = useCallback(async (noteText: string) => {
    if (noteText === initialNote) return;
    setIsSaving(true);
    try {
      await onSave(flightId, noteText);
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 1500);
    } catch {
      // silently fail, user can retry
    } finally {
      setIsSaving(false);
    }
  }, [flightId, initialNote, onSave]);

  const handleSave = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    performSave(note);
    setIsEditing(false);
  }, [note, performSave]);

  const handleCancel = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    setNote(initialNote);
    setIsEditing(false);
  }, [initialNote]);

  const handleNoteChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    if (val.length > MAX_CHARS) return;
    setNote(val);

    // Debounce auto-save (500ms)
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      if (val !== initialNote) {
        performSave(val);
      }
    }, 500);
  }, [initialNote, performSave]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSave();
    } else if (e.key === 'Escape') {
      handleCancel();
    }
  }, [handleSave, handleCancel]);

  const truncateNote = (text: string, maxLen = 30) => {
    if (!text) return '';
    return text.length > maxLen ? text.slice(0, maxLen) + '...' : text;
  };

  return (
    <div className="w-full">
      <AnimatePresence mode="wait">
        {!isEditing ? (
          <motion.button
            key="collapsed"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setIsEditing(true)}
            className="w-full flex items-center gap-1.5 text-left text-xs text-muted-foreground hover:text-foreground transition-colors group/note min-h-[24px] px-1 py-0.5 rounded-md hover:bg-muted/50"
            type="button"
          >
            <MessageSquare className="h-3 w-3 flex-shrink-0 opacity-50 group-hover/note:opacity-100 transition-opacity" />
            {note ? (
              <span className="truncate">{truncateNote(note)}</span>
            ) : (
              <span className="opacity-50 italic">添加备注...</span>
            )}
          </motion.button>
        ) : (
          <motion.div
            key="expanded"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-2"
          >
            <Textarea
              ref={textareaRef}
              value={note}
              onChange={handleNoteChange}
              onKeyDown={handleKeyDown}
              placeholder="输入备注内容..."
              className="min-h-[60px] max-h-[120px] text-xs resize-none p-2 leading-relaxed"
              rows={2}
            />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                <span className={`text-[10px] ${note.length >= MAX_CHARS ? 'text-destructive' : 'text-muted-foreground/60'}`}>
                  {note.length}/{MAX_CHARS}
                </span>
                {justSaved && (
                  <motion.span
                    initial={{ opacity: 0, x: -4 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    className="text-[10px] text-green-500 flex items-center gap-0.5"
                  >
                    <Check className="h-2.5 w-2.5" />
                    已保存
                  </motion.span>
                )}
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-muted-foreground hover:text-foreground"
                  onClick={handleCancel}
                  type="button"
                >
                  <X className="h-3 w-3" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-primary hover:text-primary"
                  onClick={handleSave}
                  disabled={isSaving}
                  type="button"
                >
                  {isSaving ? (
                    <Save className="h-3 w-3 animate-pulse" />
                  ) : (
                    <Save className="h-3 w-3" />
                  )}
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
