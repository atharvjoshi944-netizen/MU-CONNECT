import axios, { AxiosInstance, AxiosError } from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/v1';

interface AuthResponse {
  user: any;
  tokens: {
    access: string;
    refresh: string;
  };
  message?: string;
}

interface LoginCredentials {
  username: string;
  password: string;
}

interface RegisterData {
  username: string;
  email: string;
  password: string;
  password_confirm: string;
  first_name?: string;
  last_name?: string;
  bio?: string;
  interests?: string;
}

interface GoogleLoginData {
  access_token?: string;
  id_token?: string;
  code?: string;
}

interface TokenRefreshData {
  refresh: string;
}

interface LogoutData {
  refresh_token: string;
}

export interface Tag {
  id: number;
  name: string;
  slug: string;
  usage_count: number;
}

export interface Author {
  id: number;
  username: string;
  full_name: string;
  avatar: string | null;
}

export interface Attachment {
  id: number;
  file: string;
  file_name: string;
  file_size: number;
  question: number | null;
  answer: number | null;
  created_at: string;
}

export interface Comment {
  id: number;
  content: string;
  author: Author;
  answer: number;
  parent?: number | null;
  created_at: string;
}

export interface Answer {
  id: number;
  content: string;
  author: Author;
  question: number;
  is_best_answer: boolean;
  vote_score: number;
  upvote_count: number;
  downvote_count: number;
  user_vote: 'upvote' | 'downvote' | null;
  attachments?: Attachment[];
  comments?: Comment[];
  created_at: string;
}

export interface Question {
  id: number;
  title: string;
  content: string;
  author: Author;
  tags: Tag[];
  view_count: number;
  answer_count: number;
  vote_score: number;
  upvote_count: number;
  downvote_count: number;
  user_vote: 'upvote' | 'downvote' | null;
  created_at: string;
  answers?: Answer[];
  attachments?: Attachment[];
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface Conversation {
  id: string | number;
  participants: any[];
  initiator_id?: string;
  status: 'pending' | 'accepted' | 'blocked';
  other_participant: any;
  last_message: any;
  unread_count: number;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string | number;
  conversation: string | number;
  sender: any;
  receiver: any;
  content: string;
  is_read: boolean;
  created_at: string;
}



class ApiClient {
  private client: AxiosInstance;
  private static instance: ApiClient;

  private constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
    });
  }

  public static getInstance(): ApiClient {
    if (!ApiClient.instance) {
      ApiClient.instance = new ApiClient();
    }
    return ApiClient.instance;
  }

  public setAuthToken(token: string): void {
    if (token) {
      this.client.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete this.client.defaults.headers.common['Authorization'];
    }
  }

  // Authentication endpoints
  public async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      const response = await this.client.post<AuthResponse>('/auth/login/', credentials);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async register(data: RegisterData): Promise<AuthResponse> {
    try {
      const response = await this.client.post<AuthResponse>('/auth/register/', data);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async loginWithGoogle(data: GoogleLoginData): Promise<AuthResponse> {
    try {
      const response = await this.client.post<AuthResponse>('/auth/google/', data);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async loginWithGitHub(data: { access_token: string }): Promise<AuthResponse> {
    try {
      const response = await this.client.post<AuthResponse>('/auth/github/', data);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async logout(data: LogoutData): Promise<{ message: string }> {
    try {
      const response = await this.client.post<{ message: string }>('/auth/logout/', data);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async refreshToken(data: TokenRefreshData): Promise<{ access: string; refresh: string }> {
    try {
      const response = await this.client.post<{ access: string; refresh: string }>(
        '/auth/token/refresh/',
        data,
        { headers: { Authorization: false } } as any // remove auth header for refresh
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async getCurrentUser(): Promise<any> {
    try {
      const response = await this.client.get('/auth/me/');
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async updateProfile(data: FormData | Partial<RegisterData>): Promise<any> {
    try {
      const response = await this.client.patch('/auth/profile/', data);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async getUserProfile(username: string): Promise<any> {
    try {
      const response = await this.client.get(`/auth/profile/${username}/`);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Generic error handler
  private handleError(error: any): Error {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError<any>;
      if (axiosError.response?.data) {
        const data = axiosError.response.data;
        
        // Handle field-specific errors
        if (typeof data === 'object') {
          const firstKey = Object.keys(data)[0];
          const firstError = data[firstKey];
          
          if (Array.isArray(firstError)) {
            return new Error(firstError[0]);
          }
          if (typeof firstError === 'string') {
            return new Error(firstError);
          }
          if (typeof firstError === 'object' && 'message' in firstError) {
            return new Error(firstError.message);
          }
        }
        
        return new Error(JSON.stringify(data));
      }
    }
    
    return error instanceof Error ? error : new Error('An unknown error occurred');
  }

  public getClient(): AxiosInstance {
    return this.client;
  }

  // Q&A endpoints
  public async getQuestions(params?: any): Promise<PaginatedResponse<Question>> {
    try {
      const response = await this.client.get<PaginatedResponse<Question>>('/questions/questions/', { params });
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async getAnswers(params?: any): Promise<PaginatedResponse<Answer>> {
    try {
      const response = await this.client.get<PaginatedResponse<Answer>>('/questions/answers/', { params });
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async getQuestion(id: number | string): Promise<Question> {
    try {
      const response = await this.client.get<Question>(`/questions/questions/${id}/`);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async createQuestion(data: { title: string; content: string; tags?: number[] }): Promise<Question> {
    try {
      // API expects tag_ids for creating tags
      const requestData = { ...data, tag_ids: data.tags };
      const response = await this.client.post<Question>('/questions/questions/', requestData);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async updateQuestion(id: number | string, data: { title?: string; content?: string; tags?: number[] }): Promise<Question> {
    try {
      const requestData = data.tags ? { ...data, tag_ids: data.tags } : data;
      const response = await this.client.patch<Question>(`/questions/questions/${id}/`, requestData);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async deleteQuestion(id: number | string): Promise<void> {
    try {
      await this.client.delete(`/questions/questions/${id}/`);
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async createAnswer(data: { content: string; question: number }): Promise<Answer> {
    try {
      const response = await this.client.post<Answer>('/questions/answers/', data);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async updateAnswer(id: number | string, data: { content: string }): Promise<Answer> {
    try {
      const response = await this.client.patch<Answer>(`/questions/answers/${id}/`, data);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async deleteAnswer(id: number | string): Promise<void> {
    try {
      await this.client.delete(`/questions/answers/${id}/`);
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async createComment(data: { content: string; answer: number; parent?: number }): Promise<Comment> {
    try {
      const response = await this.client.post<Comment>('/questions/comments/', data);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async deleteComment(id: number | string): Promise<void> {
    try {
      await this.client.delete(`/questions/comments/${id}/`);
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async voteQuestion(id: number | string, voteType: 'upvote' | 'downvote'): Promise<{status: string}> {
    try {
      const response = await this.client.post<{status: string}>(`/questions/questions/${id}/vote/`, { vote_type: voteType });
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async voteAnswer(id: number | string, voteType: 'upvote' | 'downvote'): Promise<{status: string}> {
    try {
      const response = await this.client.post<{status: string}>(`/questions/answers/${id}/vote/`, { vote_type: voteType });
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async acceptAnswer(id: number | string): Promise<{status: string}> {
    try {
      const response = await this.client.post<{status: string}>(`/questions/answers/${id}/accept/`);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async getTags(params?: any): Promise<PaginatedResponse<Tag>> {
    try {
      const response = await this.client.get<PaginatedResponse<Tag>>('/questions/tags/', { params });
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async uploadAttachment(file: File, questionId?: number, answerId?: number): Promise<Attachment> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (questionId) formData.append('question', questionId.toString());
      if (answerId) formData.append('answer', answerId.toString());
      
      const response = await this.client.post<Attachment>('/questions/attachments/', formData);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // --- Messaging Attachments ---
  public async uploadMessageAttachment(file: File): Promise<{ url: string; filename: string }> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await this.client.post<{ url: string; filename: string }>('/messages/messages/upload/', formData);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async deleteAttachment(id: number | string): Promise<void> {
    try {
      await this.client.delete(`/questions/attachments/${id}/`);
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Messaging Endpoints
  public async getConversations(): Promise<PaginatedResponse<Conversation>> {
    try {
      const response = await this.client.get<PaginatedResponse<Conversation>>('/messages/conversations/');
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async getOrCreateConversation(data: { user_id?: number, username?: string }): Promise<Conversation> {
    try {
      const response = await this.client.post<Conversation>('/messages/conversations/get_or_create/', data);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async getMessages(conversationId: string | number): Promise<PaginatedResponse<ChatMessage> | any> {
    try {
      const response = await this.client.get('/messages/messages/', {
        params: { conversation: conversationId }
      });
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async markMessagesRead(conversationId: string | number): Promise<any> {
    try {
      const response = await this.client.post('/messages/messages/mark_read/', { conversation_id: conversationId });
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async sendMessage(data: { conversation_id: string | number, content: string, receiver_id: number }): Promise<any> {
    try {
      const response = await this.client.post('/messages/messages/send/', data);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async acceptConversation(conversationId: string | number): Promise<any> {
    try {
      const response = await this.client.post(`/messages/conversations/${conversationId}/accept/`);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  public async blockConversation(conversationId: string | number): Promise<any> {
    try {
      const response = await this.client.post(`/messages/conversations/${conversationId}/block/`);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }
}

export default ApiClient.getInstance();
