// Genera el hash bcrypt de una contraseña para guardarla en la base de datos.
// Uso:  npm run hash -- "MiNuevaClave"
import bcrypt from 'bcryptjs';

const clave = process.argv[2];
if (!clave || clave.length < 6 || clave.length > 72) {
    console.error('Uso: npm run hash -- "contraseña de 6 a 72 caracteres"');
    process.exit(1);
}
console.log(await bcrypt.hash(clave, 10));