import { Role } from '../../common/decorators/roles.decorator';
export declare class UpdateUserDto {
    name?: string;
    role?: Role;
    newPassword?: string;
    isActive?: boolean;
}
