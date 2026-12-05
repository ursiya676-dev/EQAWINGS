import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, CheckCircle2, FolderKanban, ListChecks, Loader2, Plus, X } from 'lucide-react';
import { PriorityLevel, ProjectStatus } from '../../types';
import { EmptyState } from '../../components/admin/EmptyState';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';

interface DbProject {
  id: string;
  title: string;
  description: string | null;
  vertical: string;
  status: ProjectStatus;
  priority: PriorityLevel;
  progress: number;
  deadline: string | null;
}

interface DbTask {
  id: string;
  project_id: string;
  title: string;
  status: 'todo' | 'in_progress' | 'review' | 'done';
  priority: PriorityLevel;
  due_date: string | null;
}

export const ProjectsPage: React.FC = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState<DbProject[]>([]);
  const [tasksByProject, setTasksByProject] = useState<Record<string, DbTask[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | ProjectStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<DbProject | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');

  const [title, setTitle] = useState('');
  const [vertical, setVertical] = useState('Social Media Agency');
  const [priority, setPriority] = useState<PriorityLevel>('medium');
  const [deadline, setDeadline] = useState('');

  const canManage = user?.role === 'super_admin' || user?.role === 'manager';

  const fetchAll = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [{ data: projData, error: projErr }, { data: taskData }] = await Promise.all([
      supabase.from('projects').select('*').order('created_at', { ascending: false }),
      supabase.from('tasks').select('*').order('created_at', { ascending: true }),
    ]);

    if (projErr) setError(projErr.message);
    else {
      setProjects((projData as DbProject[]) || []);
      const grouped: Record<string, DbTask[]> = {};
      ((taskData as DbTask[]) || []).forEach((t) => {
        if (!grouped[t.project_id]) grouped[t.project_id] = [];
        grouped[t.project_id].push(t);
      });
      setTasksByProject(grouped);
      setError(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !title.trim()) return;
    const { error: insErr } = await supabase.from('projects').insert({
      title: title.trim(),
      vertical,
      status: 'planning',
      priority,
      progress: 0,
      deadline: deadline || null,
      created_by: user?.id,
    });
    if (insErr) setError(insErr.message);
    else {
      setTitle('');
      setDeadline('');
      setModalOpen(false);
      fetchAll();
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !selectedProject || !newTaskTitle.trim()) return;
    const { error: insErr } = await supabase.from('tasks').insert({
      project_id: selectedProject.id,
      title: newTaskTitle.trim(),
      status: 'todo',
      priority: 'medium',
      created_by: user?.id,
    });
    if (insErr) setError(insErr.message);
    else {
      setNewTaskTitle('');
      fetchAll();
    }
  };

  const handleToggleTask = async (task: DbTask) => {
    if (!supabase) return;
    const nextStatus: DbTask['status'] = task.status === 'done' ? 'todo' : 'done';
    const { error: upErr } = await supabase
      .from('tasks')
      .update({ status: nextStatus })
      .eq('id', task.id);
    if (upErr) {
      setError(upErr.message);
      return;
    }

    // Recompute project progress from completed tasks
    const projectTasks = (tasksByProject[task.project_id] || []).map((t) =>
      t.id === task.id ? { ...t, status: nextStatus } : t
    );
    const doneCount = projectTasks.filter((t) => t.status === 'done').length;
    const pct = projectTasks.length > 0 ? Math.round((doneCount / projectTasks.length) * 100) : 0;

    if (canManage) {
      await supabase
        .from('projects')
        .update({
          progress: pct,
          status: pct === 100 ? 'completed' : pct > 0 ? 'in_progress' : 'planning',
        })
        .eq('id', task.project_id);
    }

    fetchAll();
  };

  const filtered =
    statusFilter === 'all' ? projects : projects.filter((p) => p.status === statusFilter);

  return (
    <div className="space-y-5">
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'planning', 'in_progress', 'review', 'completed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold capitalize min-h-[40px] ${
                statusFilter === st
                  ? 'bg-navy-900 text-white dark:bg-gold-400 dark:text-navy-950'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 text-xs font-semibold min-h-[44px]"
          >
            <Plus className="w-4 h-4" />
            <span>New Project</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="py-14 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-gold-500" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="w-6 h-6" />}
          title="No projects found"
          description="Create a project and add tasks to track delivery progress across Eqawings verticals."
          action={
            canManage ? (
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 text-xs font-semibold"
              >
                <Plus className="w-4 h-4" />
                <span>Create First Project</span>
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((project) => {
            const pTasks = tasksByProject[project.id] || [];
            return (
              <div
                key={project.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm space-y-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold text-gold-600 dark:text-gold-400">
                      {project.vertical}
                    </span>
                    <h3 className="text-base font-bold mt-0.5">{project.title}</h3>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize bg-slate-100 dark:bg-slate-800">
                    {project.priority}
                  </span>
                </div>

                <div>
                  <div className="flex justify-between text-xs text-slate-500 mb-1.5">
                    <span>Progress ({pTasks.length} tasks)</span>
                    <span className="font-semibold">{project.progress}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gold-400 rounded-full transition-all"
                      style={{ width: `${project.progress}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {project.deadline || 'No deadline'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedProject(project)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-navy-900 dark:text-gold-400 hover:underline"
                  >
                    <ListChecks className="w-3.5 h-3.5" />
                    <span>Manage Tasks</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tasks Drawer Modal */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedProject(null);
          }}
        >
          <div className="animate-modal w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold">{selectedProject.title}</h3>
                <p className="text-xs text-slate-500">Project Tasks</p>
              </div>
              <button type="button" onClick={() => setSelectedProject(null)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              {canManage && (
                <form onSubmit={handleAddTask} className="flex gap-2">
                  <input
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="Add a new task..."
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-xl bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 text-xs font-semibold"
                  >
                    Add
                  </button>
                </form>
              )}

              <div className="space-y-2 max-h-72 overflow-y-auto">
                {(tasksByProject[selectedProject.id] || []).length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">No tasks added yet.</p>
                ) : (
                  (tasksByProject[selectedProject.id] || []).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleToggleTask(t)}
                      className="w-full flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700 text-left"
                    >
                      <span
                        className={`text-sm ${
                          t.status === 'done' ? 'line-through text-slate-400' : 'font-medium'
                        }`}
                      >
                        {t.title}
                      </span>
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 ${
                          t.status === 'done' ? 'text-emerald-500' : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Project Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="animate-modal w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-bold">Create Project</h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleCreateProject} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                  Project Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Vertical
                  </label>
                  <select
                    value={vertical}
                    onChange={(e) => setVertical(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  >
                    <option>Trading &amp; Financial Knowledge</option>
                    <option>Social Media Agency</option>
                    <option>Education</option>
                    <option>Books</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                  Deadline
                </label>
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-navy-900 dark:bg-gold-400 text-white dark:text-navy-950 text-xs font-semibold"
                >
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
