import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { XMarkIcon } from '@heroicons/react/24/outline';

const headerSteps = [
  {
    target: '[data-tour="header-notifications"]',
    title: 'Stay on top of updates',
    description: 'Your notifications show new tasks, approvals and mentions. The red badge counts what you haven’t seen.',
  },
  {
    target: '[data-tour="header-refresh"]',
    title: 'See the latest information',
    description: 'Refresh to load the latest tasks, reports and notifications without leaving this page.',
  },
  {
    target: '[data-tour="header-profile"]',
    title: 'Your account, right here',
    description: 'Open your profile menu to view your account or log out securely.',
  },
];

const employeeDashboardSteps = [
  {
    target: '[data-tour="employee-duration-filter"]',
    title: 'Choose a time period',
    description: 'Use the duration filter to view dashboard activity for this week, this month, or a custom date range.',
  },
  {
    target: '[data-tour="employee-upcoming-deadlines"]',
    title: 'Upcoming deadlines',
    description: 'Check which tasks are due soon and how much time remains. Select View All to open your tasks.',
  },
  {
    target: '[data-tour="employee-active-tasks"]',
    title: 'Your active tasks',
    description: 'Review the tasks you are currently working on and their priority. Select View All to manage them.',
  },
  {
    target: '[data-tour="employee-recent-activity"]',
    title: 'Recent activity',
    description: 'See recent updates to your tasks and when they happened. Select View All to open your report history.',
  },
];

const employeeMyTasksSteps = [
  {
    target: '[data-tour="employee-add-on-task"]',
    title: 'Add a personal task',
    description: 'Click Add On Task to open the form. The next steps will guide you through each field.',
  },
  {
    target: '[data-tour="employee-task-summary"]',
    title: 'Task summary',
    description: 'These cards show how many tasks are active, overdue, and completed.',
  },
  {
    target: '[data-tour="employee-task-filters"]',
    title: 'Filter your tasks',
    description: 'Choose All, Active, or Completed, then use the date fields to narrow the task list.',
  },
  {
    target: '[data-tour="employee-task-list"]',
    title: 'Review task details',
    description: 'Check each task’s priority, status, and due date. Select Details to open a task.',
  },
];

const employeeDailyReportSteps = [
  {
    target: '[data-tour="daily-report-intro"]',
    title: 'Today’s progress report',
    description: 'Use this page to report your work for today. Reports can be submitted once per day before 9:00 PM; submitted reports are read-only.',
  },
  {
    target: '[data-tour="daily-report-task-list"]',
    title: 'Choose tasks to report',
    description: 'Select a task you worked on to expand its report fields. Click a task checkbox to open a guided walkthrough of the task form.',
  },
];

const dailyReportTaskSteps = [
  {
    target: '[data-tour="daily-report-task-description"]',
    title: 'Describe your progress',
    description: 'Describe what you worked on and next steps in at least 10 words. Add link is optional; screenshots are optional if your account shows that option.',
  },
  {
    target: '[data-tour="daily-report-time-spent"]',
    title: 'Record time spent',
    description: 'Enter the number of hours spent on this task. A value greater than zero is required.',
  },
  {
    target: '[data-tour="daily-report-additional-notes"]',
    title: 'Add overall notes',
    description: 'Use this optional field for blockers, comments, or other information for your manager.',
  },
  {
    target: '[data-tour="daily-report-submit"]',
    title: 'Submit your progress',
    description: 'Submit the selected tasks after completing each task description and time-spent field. You must select at least one task to report.',
  },
  {
    target: '[data-tour="daily-report-request-completion"]',
    title: 'Request task completion',
    description: 'Select completed tasks to request only those; with none selected, the request includes all displayed tasks. Confirm to send them for admin or manager review.',
  },
];

const employeeReportHistorySteps = [
  {
    target: '[data-tour="report-history-intro"]',
    title: 'Report history',
    description: 'Review your previously submitted progress reports. Use the duration filter to change the date range shown.',
  },
  {
    target: '[data-tour="report-history-filter"]',
    title: 'Filter report dates',
    description: 'Switch between week, month, or custom dates to find reports for a specific period.',
  },
  {
    target: '[data-tour="report-history-date-card"]',
    title: 'Open a report',
    description: 'Select a date card to expand that day’s notes and reported tasks. Select it again to close the details.',
  },
];

const reportHistoryDetailSteps = [
  {
    target: '[data-tour="report-history-task-card"]',
    title: 'Review your task report',
    description: 'This card shows the task reported for this date, including its title and reported progress details.',
  },
  {
    target: '[data-tour="report-history-task-status"]',
    title: 'Check task status',
    description: 'The status badge shows whether the task is approved, rejected, pending verification, in progress, or pending.',
  },
  {
    target: '[data-tour="report-history-task-time"]',
    title: 'Review time spent',
    description: 'This badge shows the number of hours you submitted for the task.',
  },
  {
    target: '[data-tour="report-history-task-description"]',
    title: 'Read the task description',
    description: 'Review the progress description you submitted for this task, and check any submitted link.',
  },
  {
    target: '[data-tour="report-history-task-details"]',
    title: 'Open full task details',
    description: 'Select Details to open the complete task information in a separate window.',
  },
];

const employeeAttendanceSteps = [
  {
    target: '[data-tour="attendance-intro"]',
    title: 'Monthly attendance',
    description: 'Review your attendance record for the current month and move between months using the calendar navigation arrows.',
  },
  {
    target: '[data-tour="attendance-calendar"]',
    title: 'Check daily attendance',
    description: 'Each date shows your recorded status. Present, absent, leave, holiday, and Sunday cells use different calendar colors.',
  },
  {
    target: '[data-tour="attendance-legend"]',
    title: 'Understand attendance colors',
    description: 'Use the legend to identify Present, Absent, On Leave, Holiday, Sunday, and dates before your joining date (shown as N/A).',
  },
  {
    target: '[data-tour="attendance-holidays"]',
    title: 'View upcoming holidays',
    description: 'Upcoming company holidays appear here with the holiday name and date.',
  },
];

const employeeAnalyticsSteps = [
  {
    target: '[data-tour="analytics-intro"]',
    title: 'Performance analytics',
    description: 'This page summarizes your task completion and progress for the selected date range.',
  },
  {
    target: '[data-tour="analytics-date-range"]',
    title: 'Choose a date range',
    description: 'Set the start and end dates to focus the analytics on tasks assigned during that period.',
  },
  {
    target: '[data-tour="analytics-summary"]',
    title: 'Read your task summary',
    description: 'These cards show average completion, total tasks, tasks in progress, and tasks awaiting verification.',
  },
  {
    target: '[data-tour="analytics-status-chart"]',
    title: 'Explore task statuses',
    description: 'The chart breaks down your tasks by status. Hover over a chart segment to inspect its value.',
  },
  {
    target: '[data-tour="analytics-metric-definitions"]',
    title: 'Understand the metrics',
    description: 'Review how each summary metric is defined and what it includes.',
  },
];

const employeeHallOfFameSteps = [
  {
    target: '[data-tour="hall-of-fame-intro"]',
    title: 'Hall of Fame',
    description: 'Celebrate the Employee of the Month winners and browse recognition from different months and years.',
  },
  {
    target: '[data-tour="hall-of-fame-period"]',
    title: 'Choose a month and year',
    description: 'Use these selectors to view the winners recorded for a specific month and year.',
  },
  {
    target: '[data-tour="hall-of-fame-spotlight"]',
    title: 'Featured winner',
    description: 'The spotlight features the selected period’s winner, including their role and score when available. If there are multiple winners, additional winner cards appear below; a message appears when no winner was recorded.',
  },
];

const addOnTaskFormSteps = [
  {
    target: '[data-tour="employee-add-task-title"]',
    title: 'Enter a task title',
    description: 'Write a short, clear title for the task. This field is required.',
  },
  {
    target: '[data-tour="employee-add-task-description"]',
    title: 'Add a description',
    description: 'Add any useful details or instructions. The description is optional.',
  },
  {
    target: '[data-tour="employee-add-task-priority"]',
    title: 'Choose a priority',
    description: 'Select Low, Medium, or High to show how urgent this task is.',
  },
  {
    target: '[data-tour="employee-add-task-due-date"]',
    title: 'Set a due date',
    description: 'Choose when the task should be completed. This field is required before the task can be submitted.',
  },
  {
    target: '[data-tour="employee-add-task-cancel"]',
    title: 'Cancel and close the form',
    description: 'Use Cancel to close the form without submitting this task.',
  },
  {
    target: '[data-tour="employee-add-task-submit"]',
    title: 'Submit the task',
    description: 'Select Add Task to submit it. A title and due date are required; after it is created, it will appear in your task list.',
  },
];

const employeeDashboardTourSteps = [...headerSteps, ...employeeDashboardSteps];
const employeeMyTasksTourSteps = employeeMyTasksSteps;
const cloudPuffs = Array.from({ length: 12 }, (_, index) => `p${index + 1}`);

const HeaderUserManualTour = ({
  isOpen,
  onClose,
  includeHeaderSteps = false,
  includeEmployeeDashboardSteps = false,
  includeMyTasksSteps = false,
  includeMyDailyReportSteps = false,
  includeReportHistorySteps = false,
  includeAttendanceSteps = false,
  includeAnalyticsSteps = false,
  includeHallOfFameSteps = false,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState(null);
  const [isAddTaskFormTour, setIsAddTaskFormTour] = useState(false);
  const [isDailyReportFormTour, setIsDailyReportFormTour] = useState(false);
  const [isReportHistoryDetailTour, setIsReportHistoryDetailTour] = useState(false);
  const targetRef = useRef(null);
  const cloudCardRef = useRef(null);
  const hasPositionedRef = useRef(false);
  const [cloudAnchorX, setCloudAnchorX] = useState(300);
  const [cloudPosition, setCloudPosition] = useState(null);
  const steps = useMemo(() => {
    if (includeMyTasksSteps && isAddTaskFormTour) return addOnTaskFormSteps;
    if (includeMyDailyReportSteps && isDailyReportFormTour) return dailyReportTaskSteps;
    if (includeReportHistorySteps && isReportHistoryDetailTour) return reportHistoryDetailSteps;
    if (includeAttendanceSteps) return employeeAttendanceSteps;
    if (includeAnalyticsSteps) return employeeAnalyticsSteps;
    if (includeHallOfFameSteps) return employeeHallOfFameSteps;
    if (includeMyDailyReportSteps) return employeeDailyReportSteps;
    if (includeReportHistorySteps) return employeeReportHistorySteps;
    if (includeMyTasksSteps) return employeeMyTasksTourSteps;
    if (includeEmployeeDashboardSteps) return employeeDashboardTourSteps;
    if (includeHeaderSteps) return headerSteps;
    return [];
  }, [
    includeHeaderSteps,
    includeEmployeeDashboardSteps,
    includeMyTasksSteps,
    includeMyDailyReportSteps,
    includeReportHistorySteps,
    includeAttendanceSteps,
    includeAnalyticsSteps,
    includeHallOfFameSteps,
    isAddTaskFormTour,
    isDailyReportFormTour,
    isReportHistoryDetailTour,
  ]);

  useLayoutEffect(() => {
    if (!isOpen) return undefined;

    let attempts = 0;
    let locateTimer;

    const measure = () => {
      if (!targetRef.current?.isConnected) return;
      const rect = targetRef.current.getBoundingClientRect();
      setTargetRect({
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
        borderRadius: window.getComputedStyle(targetRef.current).borderRadius,
      });
      const cardRect = cloudCardRef.current?.getBoundingClientRect();
      if (cardRect) {
        const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
        const viewportHeight = window.innerHeight;
        const sidePadding = 48;
        const left = Math.max(
          sidePadding,
          Math.min(
            rect.left + rect.width / 2 - cardRect.width / 2,
            viewportWidth - cardRect.width - sidePadding
          )
        );
        const belowTop = rect.bottom + 66;
        const cloudBottomSpace = 52;
        const fitsBelow = belowTop + cardRect.height + cloudBottomSpace <= viewportHeight - 12;
        const aboveTop = rect.top - cardRect.height - 66;
        const top = fitsBelow
          ? belowTop
          : Math.max(12, Math.min(aboveTop, viewportHeight - cardRect.height - cloudBottomSpace));

        setCloudPosition({
          left,
          top,
          placement: fitsBelow ? 'below' : 'above',
          animate: hasPositionedRef.current,
        });
        hasPositionedRef.current = true;
        setCloudAnchorX(Math.max(
          44,
          Math.min(rect.left + rect.width / 2 - left, cardRect.width - 44)
        ));
      }
    };

    const locateTarget = () => {
      targetRef.current = document.querySelector(steps[stepIndex].target);
      if (!targetRef.current && attempts < 20) {
        attempts += 1;
        locateTimer = window.setTimeout(locateTarget, 50);
        return;
      }

      if (!targetRef.current) {
        setTargetRect(null);
        return;
      }

      targetRef.current.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'nearest',
        inline: 'nearest',
      });
      measure();
    };

    locateTarget();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);

    return () => {
      window.clearTimeout(locateTimer);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [isOpen, stepIndex, steps]);

  useEffect(() => {
    if (!isOpen || !includeMyTasksSteps || isAddTaskFormTour || stepIndex !== 0) return undefined;
    const addTaskButton = document.querySelector('[data-tour="employee-add-on-task"]');
    if (!addTaskButton) return undefined;

    const startFormTour = () => {
      setIsAddTaskFormTour(true);
      setStepIndex(0);
    };
    addTaskButton.addEventListener('click', startFormTour);
    return () => addTaskButton.removeEventListener('click', startFormTour);
  }, [isOpen, includeMyTasksSteps, isAddTaskFormTour, stepIndex]);

  useEffect(() => {
    if (!isOpen || !includeMyDailyReportSteps || isDailyReportFormTour || stepIndex !== 1) return undefined;
    const taskSelectionButtons = document.querySelectorAll('[data-tour="daily-report-select-task"]');
    if (taskSelectionButtons.length === 0) return undefined;

    const startFormTour = () => {
      setIsDailyReportFormTour(true);
      setStepIndex(0);
    };
    taskSelectionButtons.forEach(button => button.addEventListener('click', startFormTour));
    return () => taskSelectionButtons.forEach(button => button.removeEventListener('click', startFormTour));
  }, [isOpen, includeMyDailyReportSteps, isDailyReportFormTour, stepIndex]);

  useEffect(() => {
    if (!isOpen || !includeReportHistorySteps || isReportHistoryDetailTour || stepIndex !== 2) return undefined;
    const dateCards = document.querySelectorAll('[data-tour="report-history-date-card"]');
    if (dateCards.length === 0) return undefined;

    const startDetailTour = () => {
      setIsReportHistoryDetailTour(true);
      setStepIndex(0);
    };
    dateCards.forEach(card => card.addEventListener('click', startDetailTour));
    return () => dateCards.forEach(card => card.removeEventListener('click', startDetailTour));
  }, [isOpen, includeReportHistorySteps, isReportHistoryDetailTour, stepIndex]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = event => {
      if (event.key === 'Escape') {
        setStepIndex(0);
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const finishTour = () => {
    setIsAddTaskFormTour(false);
    setIsDailyReportFormTour(false);
    setIsReportHistoryDetailTour(false);
    setStepIndex(0);
    onClose();
  };

  const goToStep = nextIndex => {
    if (nextIndex < 0) return;
    if (nextIndex >= steps.length) {
      finishTour();
      return;
    }
    setStepIndex(nextIndex);
  };

  if (!isOpen) return null;

  const step = steps[stepIndex];

  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-[100]" aria-live="polite">
      <style>{`
        .header-tour-cloud-card {
          position: fixed;
          width: min(392px, calc(100vw - 56px));
          padding: 40px 36px 36px;
          color: #1F1633;
          filter: drop-shadow(0 22px 24px rgba(40,60,120,.30));
          transform-origin: var(--ax, 300px) var(--ay, 0%);
          transition: left 420ms cubic-bezier(.22,1,.36,1), top 420ms cubic-bezier(.22,1,.36,1);
          will-change: left, top;
        }
        @keyframes header-tour-cloud-enter {
          from { opacity: 0; transform: scale(.08); }
          to { opacity: 1; transform: scale(1); }
        }
        .header-tour-cloud {
          --hi: #FFFFFF;
          --lo: #AEB9DC;
          position: absolute;
          inset: 0;
          z-index: -1;
          pointer-events: none;
          filter: url(#header-tour-cloudfx);
        }
        .header-tour-cloud span {
          position: absolute;
          border-radius: 50%;
          background: radial-gradient(circle at 48% 26%, var(--hi) 50%, #D7DCEC 80%, var(--lo) 100%);
          box-shadow: inset 0 -14px 18px -8px var(--lo);
        }
        .header-tour-cloud .base {
          inset: 30px 14px 12px;
          border-radius: 70px;
          background: linear-gradient(var(--hi) 55%, #E1E5F1);
          box-shadow: inset 0 -18px 24px -12px var(--lo);
        }
        .header-tour-cloud .p1 { left: -3%; top: 8%; width: 96px; height: 96px; }
        .header-tour-cloud .p2 { left: 6%; top: -18px; width: 112px; height: 112px; }
        .header-tour-cloud .p3 { left: 26%; top: -34px; width: 124px; height: 124px; }
        .header-tour-cloud .p4 { left: 52%; top: -40px; width: 130px; height: 130px; }
        .header-tour-cloud .p5 { left: 76%; top: -20px; width: 112px; height: 112px; }
        .header-tour-cloud .p6 { right: -5%; top: 24%; width: 104px; height: 104px; }
        .header-tour-cloud .p7 { right: 2%; bottom: -10px; width: 96px; height: 96px; }
        .header-tour-cloud .p8 { left: 62%; bottom: -18px; width: 100px; height: 100px; }
        .header-tour-cloud .p9 { left: 38%; bottom: -22px; width: 108px; height: 108px; }
        .header-tour-cloud .p10 { left: 16%; bottom: -18px; width: 100px; height: 100px; }
        .header-tour-cloud .p11 { left: -4%; bottom: -6px; width: 88px; height: 88px; }
        .header-tour-cloud .p12 { left: -26px; top: 44%; width: 92px; height: 92px; }
        .header-tour-cloud .t1 { left: var(--ax, 300px); top: -52px; width: 20px; height: 20px; transform: translateX(-50%); }
        .header-tour-cloud .t2 { left: var(--ax, 300px); top: -70px; width: 11px; height: 11px; transform: translateX(-50%); }
        .header-tour-cloud .t1.below-target { top: auto; bottom: -52px; }
        .header-tour-cloud .t2.below-target { top: auto; bottom: -70px; }
        .header-tour-cloud .t1, .header-tour-cloud .t2 {
          transition: left 420ms cubic-bezier(.22,1,.36,1);
        }
        @media (max-width: 480px) {
          .header-tour-cloud-card {
            width: calc(100vw - 56px);
            padding: 36px 28px 30px;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .header-tour-cloud-card, .header-tour-cloud .t1, .header-tour-cloud .t2 {
            transition: none;
            will-change: auto;
          }
          .header-tour-cloud-card { animation: none !important; }
        }
      `}</style>
      <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
        <filter id="header-tour-cloudfx" x="-30%" y="-45%" width="160%" height="190%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.017"
            numOctaves="5"
            seed="7"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="46"
            xChannelSelector="R"
            yChannelSelector="G"
            result="cloud-edge"
          />
          <feGaussianBlur in="cloud-edge" stdDeviation="1.1" />
        </filter>
      </svg>
      {targetRect && (
        <div
          aria-hidden="true"
          className="fixed border-2 border-purple-300 transition-all duration-200"
          style={{
            top: targetRect.top - 6,
            left: targetRect.left - 6,
            width: targetRect.width + 12,
            height: targetRect.height + 12,
            borderRadius: targetRect.borderRadius,
            boxShadow: '0 0 0 9999px rgba(39, 31, 53, 0.4), 0 0 22px 4px rgba(142, 95, 208, 0.65)',
          }}
        />
      )}

      <div
        ref={cloudCardRef}
        className="header-tour-cloud-card pointer-events-auto fixed"
        style={{
          '--ax': `${cloudAnchorX}px`,
          '--ay': cloudPosition?.placement === 'above' ? '100%' : '0%',
          visibility: cloudPosition ? 'visible' : 'hidden',
          transition: cloudPosition?.animate ? undefined : 'none',
          animation: cloudPosition && !cloudPosition.animate
            ? 'header-tour-cloud-enter 480ms cubic-bezier(.16,1,.3,1) both'
            : 'none',
          ...(cloudPosition
            ? { left: cloudPosition.left, top: cloudPosition.top }
            : { left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }),
        }}
      >
        <div className="header-tour-cloud" aria-hidden="true">
          {cloudPuffs.map(puff => <span key={puff} className={puff} />)}
          <span className="base" />
          <span className={`t1 ${cloudPosition?.placement === 'above' ? 'below-target' : ''}`} />
          <span className={`t2 ${cloudPosition?.placement === 'above' ? 'below-target' : ''}`} />
        </div>

        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="header-manual-title"
          className="relative z-10"
        >
          <div className="mb-4 flex items-center justify-between">
            <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-bold text-purple-700">
              Step {stepIndex + 1} of {steps.length}
            </span>
            <button
              type="button"
              onClick={finishTour}
              aria-label="Close user guide"
              className="rounded-full p-1.5 text-slate-500 transition hover:bg-purple-50 hover:text-purple-700"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>

          <h2 id="header-manual-title" className="text-xl font-bold tracking-tight text-slate-900">
            {step.title}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
            {step.description}
          </p>

          <div className="mt-4 flex gap-1.5" aria-label={`Step ${stepIndex + 1} of ${steps.length}`}>
            {steps.map((tourStep, index) => (
              <span
                key={tourStep.target}
                className="h-1.5 flex-1 overflow-hidden rounded-full bg-purple-100"
              >
                {index <= stepIndex && (
                  <span
                    className="block h-full rounded-full"
                    style={{ background: 'linear-gradient(90deg,#6D35D4,#8E5FD0)' }}
                  />
                )}
              </span>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between">
            <button
              type="button"
              onClick={finishTour}
              className="rounded-lg px-1.5 py-2 text-sm font-semibold text-slate-500 transition hover:text-purple-700"
            >
              Skip tour
            </button>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => goToStep(stepIndex - 1)}
                disabled={stepIndex === 0}
                className="min-h-8 rounded-lg border px-3 py-1.5 text-xs font-bold transition focus:outline-none focus:ring-2 focus:ring-purple-400 focus:ring-offset-2 disabled:cursor-not-allowed"
                style={{
                  borderColor: stepIndex === 0 ? '#D8D0E6' : '#6D35D4',
                  backgroundColor: stepIndex === 0 ? '#F3F0F8' : '#FFFFFF',
                  color: stepIndex === 0 ? '#8E849E' : '#5B2CA0',
                }}
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => goToStep(stepIndex + 1)}
                className="min-h-8 rounded-lg px-4 py-1.5 text-xs font-bold shadow-sm transition hover:brightness-95 focus:outline-none focus:ring-2 focus:ring-purple-400 focus:ring-offset-2"
                style={{ backgroundColor: '#6D35D4', color: '#FFFFFF' }}
              >
                {stepIndex === steps.length - 1 ? 'Finish' : 'Next'}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>,
    document.body
  );
};

export default HeaderUserManualTour;
