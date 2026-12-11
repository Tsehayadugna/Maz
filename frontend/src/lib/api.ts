export class ApiError extends Error {
  status: number;
  code?: string;
  email?: string;
  constructor(message: string, status: number, code?: string, email?: string) {
    super(message);
    this.status = status;
    this.code = code;
    this.email = email;
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const isFormData = typeof FormData !== 'undefined' && init.body instanceof FormData;
  const headers = new Headers(init.headers || {});
  if (!isFormData && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(path, {
    ...init,
    headers,
    credentials: 'include'
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(
      data.error || `Request failed (${response.status})`,
      response.status,
      data.code,
      data.email
    );
  }
  return data as T;
}

export function roleToSlug(role: string): string {
  return role.toLowerCase();
}

export function roleLabel(role: string): string {
  const map: Record<string, string> = {
    HOSPITAL: 'Hospital team',
    PHARMACY: 'Pharmacy team',
    DOCTOR: 'Doctor',
    PATIENT: 'Patient',
    ADMIN: 'Administrator',
    hospital: 'Hospital team',
    pharmacy: 'Pharmacy team',
    doctor: 'Doctor',
    patient: 'Patient',
    admin: 'Administrator'
  };
  return map[role] || role;
}
