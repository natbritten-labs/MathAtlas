'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw, Play, Calendar } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

interface Exam {
  id: string;
  name: string;
  x: number;
  y: number;
  timeSlot: number | null;
}

interface Conflict {
  exam1: string;
  exam2: string;
}

const TIME_SLOTS = ['9:00 AM', '11:00 AM', '2:00 PM', '4:00 PM'];
const SLOT_COLORS = ['#EF4444', '#3B82F6', '#22C55E', '#F59E0B'];

/**
 * Demo 4: Graph Coloring Applications
 * Exam scheduling as a graph coloring problem
 */
export function ColoringApplications() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [exams, setExams] = useState<Exam[]>([
    { id: 'math', name: 'Math', x: 80, y: 80, timeSlot: null },
    { id: 'physics', name: 'Physics', x: 200, y: 50, timeSlot: null },
    { id: 'chemistry', name: 'Chemistry', x: 320, y: 80, timeSlot: null },
    { id: 'biology', name: 'Biology', x: 120, y: 180, timeSlot: null },
    { id: 'history', name: 'History', x: 280, y: 180, timeSlot: null },
  ]);

  const [conflicts] = useState<Conflict[]>([
    { exam1: 'math', exam2: 'physics' }, // Same students take both
    { exam1: 'math', exam2: 'biology' },
    { exam1: 'physics', exam2: 'chemistry' },
    { exam1: 'physics', exam2: 'biology' },
    { exam1: 'chemistry', exam2: 'history' },
    { exam1: 'biology', exam2: 'history' },
  ]);

  const [isAnimating, setIsAnimating] = useState(false);
  const [selectedExam, setSelectedExam] = useState<string | null>(null);

  const canvasWidth = 400;
  const canvasHeight = 240;
  const examRadius = 28;

  // Get neighbors (conflicting exams)
  const getConflictingExams = useCallback(
    (examId: string): string[] => {
      return conflicts
        .filter((c) => c.exam1 === examId || c.exam2 === examId)
        .map((c) => (c.exam1 === examId ? c.exam2 : c.exam1));
    },
    [conflicts]
  );

  // Check for scheduling conflicts
  const getSchedulingConflicts = useCallback((): Conflict[] => {
    return conflicts.filter((c) => {
      const exam1 = exams.find((e) => e.id === c.exam1);
      const exam2 = exams.find((e) => e.id === c.exam2);
      return (
        exam1?.timeSlot !== null &&
        exam2?.timeSlot !== null &&
        exam1?.timeSlot === exam2?.timeSlot
      );
    });
  }, [exams, conflicts]);

  // Greedy scheduling
  const runGreedyScheduling = async () => {
    setIsAnimating(true);
    setExams(exams.map((e) => ({ ...e, timeSlot: null })));

    await new Promise((r) => setTimeout(r, 300));

    const scheduled = new Map<string, number>();
    const examOrder = [...exams];

    for (const exam of examOrder) {
      // Find time slots used by conflicting exams
      const conflictingSlots = new Set<number>();
      for (const conflictId of getConflictingExams(exam.id)) {
        const slot = scheduled.get(conflictId);
        if (slot !== undefined) {
          conflictingSlots.add(slot);
        }
      }

      // Find smallest available slot
      let slot = 0;
      while (conflictingSlots.has(slot) && slot < TIME_SLOTS.length) {
        slot++;
      }

      if (slot < TIME_SLOTS.length) {
        scheduled.set(exam.id, slot);
        setExams((prev) =>
          prev.map((e) => (e.id === exam.id ? { ...e, timeSlot: slot } : e))
        );
      }

      await new Promise((r) => setTimeout(r, 500));
    }

    setIsAnimating(false);
  };

  // Manual scheduling
  const scheduleExam = (examId: string, slot: number) => {
    setExams(
      exams.map((e) => (e.id === examId ? { ...e, timeSlot: slot } : e))
    );
    setSelectedExam(null);
  };

  // Reset
  const handleReset = () => {
    setExams(exams.map((e) => ({ ...e, timeSlot: null })));
    setSelectedExam(null);
  };

  // Find exam at position
  const findExamAt = useCallback(
    (x: number, y: number): Exam | undefined => {
      return exams.find((e) => {
        const dx = e.x - x;
        const dy = e.y - y;
        return Math.sqrt(dx * dx + dy * dy) <= examRadius;
      });
    },
    [exams]
  );

  // Draw
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    const scheduleConflicts = getSchedulingConflicts();

    // Draw conflict edges
    conflicts.forEach((conflict) => {
      const exam1 = exams.find((e) => e.id === conflict.exam1);
      const exam2 = exams.find((e) => e.id === conflict.exam2);
      if (!exam1 || !exam2) return;

      const hasConflict = scheduleConflicts.some(
        (sc) =>
          (sc.exam1 === conflict.exam1 && sc.exam2 === conflict.exam2) ||
          (sc.exam1 === conflict.exam2 && sc.exam2 === conflict.exam1)
      );

      ctx.beginPath();
      ctx.moveTo(exam1.x, exam1.y);
      ctx.lineTo(exam2.x, exam2.y);
      ctx.strokeStyle = hasConflict ? '#EF4444' : '#CBD5E1';
      ctx.lineWidth = hasConflict ? 4 : 2;
      ctx.stroke();

      // Draw "conflict" indicator
      if (!hasConflict) {
        const midX = (exam1.x + exam2.x) / 2;
        const midY = (exam1.y + exam2.y) / 2;
        ctx.fillStyle = '#94A3B8';
        ctx.font = '10px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('conflict', midX, midY - 5);
      }
    });

    // Draw exams
    exams.forEach((exam) => {
      const isSelected = exam.id === selectedExam;

      ctx.beginPath();
      ctx.arc(exam.x, exam.y, examRadius, 0, Math.PI * 2);

      if (exam.timeSlot !== null) {
        ctx.fillStyle = SLOT_COLORS[exam.timeSlot];
      } else {
        ctx.fillStyle = '#94A3B8';
      }
      ctx.fill();

      ctx.strokeStyle = isSelected ? '#8B5CF6' : '#1F2937';
      ctx.lineWidth = isSelected ? 4 : 2;
      ctx.stroke();

      // Exam name
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 11px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(exam.name, exam.x, exam.y);
    });
  }, [exams, conflicts, selectedExam, getSchedulingConflicts]);

  // Handle canvas click
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isAnimating) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const exam = findExamAt(x, y);
    if (exam) {
      setSelectedExam(exam.id === selectedExam ? null : exam.id);
    } else {
      setSelectedExam(null);
    }
  };

  const scheduleConflicts = getSchedulingConflicts();
  const scheduledCount = exams.filter((e) => e.timeSlot !== null).length;
  const slotsUsed = new Set(
    exams.filter((e) => e.timeSlot !== null).map((e) => e.timeSlot)
  ).size;
  const isComplete = scheduledCount === exams.length;
  const isValid = scheduleConflicts.length === 0;

  return (
    <div>
      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-4 mb-6 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
        <Calendar className="w-5 h-5 text-gray-500" />
        <span className="text-sm font-medium text-foreground/80">Time Slots:</span>
        {TIME_SLOTS.map((slot, i) => (
          <div key={i} className="flex items-center gap-2">
            <div
              className="w-4 h-4 rounded"
              style={{ backgroundColor: SLOT_COLORS[i] }}
            />
            <span className="text-sm text-muted-foreground">{slot}</span>
          </div>
        ))}
      </div>

      {/* Canvas */}
      <div className="mb-6">
        <div className="bg-gradient-to-br from-violet-50 to-purple-50 dark:from-violet-950 dark:to-purple-950 rounded-lg p-3 border-2 border-violet-200 dark:border-violet-800">
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            onClick={handleCanvasClick}
            className="cursor-pointer bg-card rounded w-full"
            aria-label="Exam scheduling graph"
          />
        </div>
        <p className="text-xs text-center text-muted-foreground mt-2">
          Click an exam to select it, then choose a time slot below
        </p>
      </div>

      {/* Manual Scheduling */}
      {selectedExam && (
        <div className="p-4 bg-violet-50 dark:bg-violet-900/30 rounded-lg border border-violet-200 dark:border-violet-800 mb-6">
          <h4 className="font-semibold text-violet-900 dark:text-violet-200 mb-3">
            Schedule: {exams.find((e) => e.id === selectedExam)?.name}
          </h4>
          <div className="flex flex-wrap gap-2">
            {TIME_SLOTS.map((slot, i) => {
              const wouldConflict = getConflictingExams(selectedExam).some(
                (conflictId) => exams.find((e) => e.id === conflictId)?.timeSlot === i
              );
              return (
                <button
                  key={i}
                  onClick={() => scheduleExam(selectedExam, i)}
                  disabled={wouldConflict}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    wouldConflict
                      ? 'bg-gray-200 dark:bg-gray-600 text-gray-400 cursor-not-allowed'
                      : 'hover:opacity-80'
                  }`}
                  style={{
                    backgroundColor: wouldConflict ? undefined : SLOT_COLORS[i],
                    color: wouldConflict ? undefined : 'white',
                  }}
                >
                  {slot}
                  {wouldConflict && ' (conflict)'}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg text-center">
          <div className="text-xl font-bold text-foreground/80">
            {scheduledCount} / {exams.length}
          </div>
          <div className="text-xs text-muted-foreground">Exams Scheduled</div>
        </div>
        <div className="p-3 bg-violet-50 dark:bg-violet-900/30 rounded-lg text-center">
          <div className="text-xl font-bold text-violet-600 dark:text-violet-400">
            {slotsUsed}
          </div>
          <div className="text-xs text-violet-700 dark:text-violet-300">Time Slots Used</div>
        </div>
        <div
          className={`p-3 rounded-lg text-center ${
            isValid
              ? 'bg-emerald-50 dark:bg-emerald-900/30'
              : 'bg-red-50 dark:bg-red-900/30'
          }`}
        >
          <div
            className={`text-xl font-bold ${
              isValid
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {scheduleConflicts.length}
          </div>
          <div className="text-xs text-muted-foreground">Conflicts</div>
        </div>
      </div>

      {/* Result */}
      {isComplete && isValid && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg border border-emerald-200 dark:border-emerald-800 mb-6 text-center">
          <div className="font-bold text-lg text-emerald-700 dark:text-emerald-300">
            All exams scheduled successfully!
          </div>
          <div className="text-sm text-emerald-600 dark:text-emerald-400 mt-1">
            No student has overlapping exams
          </div>
        </div>
      )}

      {scheduleConflicts.length > 0 && (
        <div className="p-4 bg-red-50 dark:bg-red-900/30 rounded-lg border border-red-200 dark:border-red-800 mb-6 text-center">
          <div className="font-bold text-red-700 dark:text-red-300">
            Scheduling conflict!
          </div>
          <div className="text-sm text-red-600 dark:text-red-400">
            Some students have overlapping exams
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-wrap gap-3 justify-center">
        <button
          onClick={runGreedyScheduling}
          disabled={isAnimating}
          className="flex items-center gap-2 px-6 py-3 bg-teal-600 hover:bg-primary/90 dark:bg-teal-500 dark:hover:bg-teal-600 disabled:opacity-50 text-white font-semibold rounded-lg transition-colors"
        >
          <Play className="w-5 h-5" />
          Auto Schedule
        </button>
        <ActionButton onClick={handleReset} size="default" disabled={isAnimating} className="gap-2">
          <RotateCcw className="w-4 h-4" />
          Clear Schedule
        </ActionButton>
      </div>
    </div>
  );
}
