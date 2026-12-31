import ApiError from '../utils/ApiError.js';

export default function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      return next(new ApiError(400, 'Validation failed', result.error.issues.map((issue) => ({
        field: issue.path.join('.') || source,
        message: issue.message,
      }))));
    }
    req[`validated${source[0].toUpperCase()}${source.slice(1)}`] = result.data;
    return next();
  };
}
