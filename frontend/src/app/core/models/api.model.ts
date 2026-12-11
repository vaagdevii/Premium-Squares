/** The envelope every API response uses. */
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface FieldError {
  field: string;
  message: string;
}

/** An error that is safe to show to the person using the site. */
export interface ApiFailure {
  status: number;
  code: string;
  message: string;
  fields: FieldError[];
}
