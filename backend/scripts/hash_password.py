import getpass

import bcrypt

pw = getpass.getpass("New admin password: ")
print(bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode())
