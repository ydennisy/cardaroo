class DomainError extends Error {
  code: string;

  constructor({ code, message }: { code: string; message: string }) {
    super(message);
    this.code = code;
    this.name = new.target.name;
  }
}

class ProhibitedContentError extends DomainError {
  constructor() {
    super({
      code: 'PROHIBITED_CONTENT',
      message: 'cannot generate cards with images of famous people',
    });
  }
}

const isDomainError = (error: unknown): error is DomainError => {
  return error instanceof DomainError;
};

const toErrorResponse = (error: DomainError) => {
  return {
    error: {
      code: error.code,
      message: error.message,
    },
  };
};

export { DomainError, ProhibitedContentError, isDomainError, toErrorResponse };
