export interface PagedResult<T> {
  totalCount: number;
  items: T[];
}

export interface ListResult<T> {
  items: T[];
}

export interface PageRequest {
  skipCount?: number;
  maxResultCount?: number;
  sorting?: string;
}

export const DefaultPageSize = 20;

export const pageOf = (page: number, size = DefaultPageSize): Required<Pick<PageRequest, 'skipCount' | 'maxResultCount'>> => ({
  skipCount: (page - 1) * size,
  maxResultCount: size,
});
