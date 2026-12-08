class SecurityError extends Error {

    constructor({

        stage,

        code,

        message,

        details = {}

    }) {

        super(message);

        this.name = "SecurityError";

        this.stage = stage;

        this.code = code;

        this.details = details;

        Error.captureStackTrace(this, this.constructor);

    }

}

export default SecurityError;