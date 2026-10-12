declare const _default: () => {
    port: number;
    nodeEnv: string;
    database: {
        host: string;
        port: number;
        username: string;
        password: string;
        database: string;
    };
    jwt: {
        secret: string;
        expiresIn: string;
        refreshExpiresInDays: number;
    };
    corsOrigin: string;
    uploadDir: string;
};
export default _default;
