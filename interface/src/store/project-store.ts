
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CanvasObject {
  id: string;
  type: 'image' | 'text' | 'shape';
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
  visible: boolean;
  locked: boolean;
  zIndex: number;
  src?: string; // for images
  text?: string; // for text
  fill?: string; // for shapes
}

export interface Project {
  id: string;
  title: string;
  description: string;
  thumbnail?: string;
  objects: CanvasObject[];
  createdAt: string;
  updatedAt: string;
  published: boolean;
  publishedAt?: string;
  ipfsHash?: string;
}

interface ProjectStore {
  projects: Project[];
  currentProject: Project | null;
  selectedObjectId: string | null;
  history: CanvasObject[][];
  historyIndex: number;

  // Project actions
  createProject: (title: string, description?: string, id?: string) => Project;
  loadProject: (projectId: string) => void;
  saveProject: () => void;
  deleteProject: (projectId: string) => void;
  updateProjectMeta: (updates: Partial<Pick<Project, 'title' | 'description'>>) => void;

  // Canvas actions
  addObject: (object: Omit<CanvasObject, 'id' | 'zIndex'>) => void;
  updateObject: (id: string, updates: Partial<CanvasObject>) => void;
  deleteObject: (id: string) => void;
  selectObject: (id: string | null) => void;
  reorderObject: (id: string, direction: 'up' | 'down' | 'top' | 'bottom') => void;

  // History actions
  pushHistory: () => void;
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
}

export const useProjectStore = create<ProjectStore>()(
  persist(
    (set, get) => ({
      projects: [],
      currentProject: null,
      selectedObjectId: null,
      history: [],
      historyIndex: -1,

      createProject: (title, description = '', id = crypto.randomUUID()) => {
        const newProject: Project = {
          id,
          title,
          description,
          objects: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          published: false,
        };

        set((state) => ({
          projects: [newProject, ...state.projects],
          currentProject: newProject,
          selectedObjectId: null,
          history: [[]],
          historyIndex: 0,
        }));

        return newProject;
      },

      loadProject: (projectId) => {
        const project = get().projects.find(p => p.id === projectId);
        if (project) {
          set({
            currentProject: project,
            selectedObjectId: null,
            history: [project.objects],
            historyIndex: 0,
          });
        }
      },

      saveProject: () => {
        const { currentProject, projects } = get();
        if (!currentProject) return;

        const updatedProject = {
          ...currentProject,
          updatedAt: new Date().toISOString(),
        };

        set({
          currentProject: updatedProject,
          projects: projects.map(p => p.id === currentProject.id ? updatedProject : p),
        });
      },

      deleteProject: (projectId) => {
        set((state) => ({
          projects: state.projects.filter(p => p.id !== projectId),
          currentProject: state.currentProject?.id === projectId ? null : state.currentProject,
        }));
      },

      updateProjectMeta: (updates) => {
        const { currentProject, projects } = get();
        if (!currentProject) return;

        const updatedProject = {
          ...currentProject,
          ...updates,
          updatedAt: new Date().toISOString(),
        };

        set({
          currentProject: updatedProject,
          projects: projects.map(p => p.id === currentProject.id ? updatedProject : p),
        });
      },

      addObject: (object) => {
        const { currentProject } = get();
        if (!currentProject) return;

        const newObject: CanvasObject = {
          ...object,
          id: crypto.randomUUID(),
          zIndex: currentProject.objects.length,
        };

        const updatedObjects = [...currentProject.objects, newObject];

        set((state) => ({
          currentProject: {
            ...currentProject,
            objects: updatedObjects,
          },
        }));

        get().pushHistory();
        get().saveProject();
      },

      updateObject: (id, updates) => {
        const { currentProject } = get();
        if (!currentProject) return;

        const updatedObjects = currentProject.objects.map(obj =>
          obj.id === id ? { ...obj, ...updates } : obj
        );

        set((state) => ({
          currentProject: {
            ...currentProject,
            objects: updatedObjects,
          },
        }));

        get().saveProject();
      },

      deleteObject: (id) => {
        const { currentProject } = get();
        if (!currentProject) return;

        const updatedObjects = currentProject.objects.filter(obj => obj.id !== id);

        set((state) => ({
          currentProject: {
            ...currentProject,
            objects: updatedObjects,
          },
          selectedObjectId: state.selectedObjectId === id ? null : state.selectedObjectId,
        }));

        get().pushHistory();
        get().saveProject();
      },

      selectObject: (id) => {
        set({ selectedObjectId: id });
      },

      reorderObject: (id, direction) => {
        const { currentProject } = get();
        if (!currentProject) return;

        const objects = [...currentProject.objects];
        const objectIndex = objects.findIndex(obj => obj.id === id);
        if (objectIndex === -1) return;

        const object = objects[objectIndex];
        let newZIndex = object.zIndex;

        switch (direction) {
          case 'up':
            newZIndex = Math.min(object.zIndex + 1, objects.length - 1);
            break;
          case 'down':
            newZIndex = Math.max(object.zIndex - 1, 0);
            break;
          case 'top':
            newZIndex = objects.length - 1;
            break;
          case 'bottom':
            newZIndex = 0;
            break;
        }

        // Update z-indices
        const updatedObjects = objects.map(obj => {
          if (obj.id === id) {
            return { ...obj, zIndex: newZIndex };
          } else if (direction === 'up' && obj.zIndex === newZIndex) {
            return { ...obj, zIndex: object.zIndex };
          } else if (direction === 'down' && obj.zIndex === newZIndex) {
            return { ...obj, zIndex: object.zIndex };
          }
          return obj;
        });

        set((state) => ({
          currentProject: {
            ...currentProject,
            objects: updatedObjects,
          },
        }));

        get().pushHistory();
        get().saveProject();
      },

      pushHistory: () => {
        const { currentProject, history, historyIndex } = get();
        if (!currentProject) return;

        const newHistory = history.slice(0, historyIndex + 1);
        newHistory.push([...currentProject.objects]);

        set({
          history: newHistory.slice(-50), // Keep last 50 states
          historyIndex: Math.min(newHistory.length - 1, 49),
        });
      },

      undo: () => {
        const { history, historyIndex, currentProject } = get();
        if (historyIndex <= 0 || !currentProject) return;

        const newIndex = historyIndex - 1;
        const previousState = history[newIndex];

        set({
          historyIndex: newIndex,
          currentProject: {
            ...currentProject,
            objects: [...previousState],
          },
        });

        get().saveProject();
      },

      redo: () => {
        const { history, historyIndex, currentProject } = get();
        if (historyIndex >= history.length - 1 || !currentProject) return;

        const newIndex = historyIndex + 1;
        const nextState = history[newIndex];

        set({
          historyIndex: newIndex,
          currentProject: {
            ...currentProject,
            objects: [...nextState],
          },
        });

        get().saveProject();
      },

      canUndo: () => {
        const { historyIndex } = get();
        return historyIndex > 0;
      },

      canRedo: () => {
        const { history, historyIndex } = get();
        return historyIndex < history.length - 1;
      },
    }),
    {
      name: 'vertex-art-forge-storage',
      partialize: (state) => ({ projects: state.projects }),
    }
  )
);
