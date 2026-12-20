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
    storage: {
        driver: string;
        uploadDir: string;
        minio: {
            endpoint: string;
            port: number;
            accessKey: string;
            secretKey: string;
            bucket: string;
            useSsl: boolean;
            publicUrl: string;
            presignExpirySecs: number;
        };
    };
};
export default _default;
