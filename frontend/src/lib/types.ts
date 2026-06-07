export type UserRole = 'ADMIN' | 'USER' | string;

export interface AuthResponse {
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
  expiresRefreshDays: number;
  userId: string;
  username: string;
  email: string;
  type: UserRole;
}

export interface Session extends AuthResponse {}

export interface ModuleItem {
  id: string;
  name: string;
  type: string;
  image: string | null;
  description: string | null;
}

export interface ContentItem {
  id: string;
  name: string;
  text: string | null;
  description: string | null;
  fileIds: string[];
  type: string;
  subjectId: string | null;
  topicId: string | null;
  moduleId: string | null;
}

export interface ExerciseItem {
  id: string;
  listId: string | null;
  type: string | null;
  statement: string | null;
  attachmentId: string | null;
  resolution: string | null;
  subjectId: string | null;
  topicId: string | null;
  disciplineId: string | null;
  competenceId: string | null;
  difficult: string | null;
  alternatives?: { id?: string; text: string; correct: boolean }[];
}

export interface UserExerciseItem {
  id: string;
  exerciseId: string | null;
  isCorrect: boolean | null;
  answerId: string | null;
  answeredAt: string | null;
}

export interface UserAnnotationItem {
  id: string;
  content: string;
}

export interface UserSummary {
  id: string;
  username: string;
  email: string;
  type: string;
  active: boolean;
}

export interface AdminUserCreatePayload {
  username: string;
  email: string;
  password: string;
  type: UserRole;
  active: boolean;
}

export interface AdminUserUpdatePayload {
  username?: string;
  email?: string;
  password?: string;
  type?: UserRole;
  active?: boolean;
}
