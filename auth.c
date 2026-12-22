#include <stdio.h>
#include <string.h>

#define Max_user 50
#define Len 30
#define EmailLen 60
#define ShopLen 41

char email[Max_user][EmailLen];
char password[Max_user][Len];
char shop[Max_user][ShopLen];
int usercount = 0;

int finduser(const char *e) {
    for (int i = 0; i < usercount; i++)
        if (strcmp(email[i], e) == 0) return i;
    return -1;
}

int saveusers() {
    FILE *f = fopen("users.txt", "w");
    if (f == NULL) return 0;
    for (int i = 0; i < usercount; i++)
        fprintf(f, "%s|%s|%s\n", email[i], password[i], shop[i]);
    fclose(f);
    return 1;
}

void loaduser() {
    FILE *f = fopen("users.txt", "r");
    char line[200];
    if (f == NULL) return;
    while (usercount < Max_user && fgets(line, sizeof line, f)) {
        if (sscanf(line, "%59[^|]|%29[^|]|%40[^\n]",
                   email[usercount], password[usercount], shop[usercount]) == 3)
            usercount++;
    }
    fclose(f);
}

/* 0 = ok, 1 = full, 2 = email already used, 3 = save failed, 4 = invalid input */
int createAccount(const char *e, const char *p, const char *s) {
    if (strlen(e) >= EmailLen || strlen(p) >= Len || strlen(s) >= ShopLen) return 4;
    if (strpbrk(s, "|\"\\") != NULL) return 4;
    if (usercount >= Max_user) return 1;
    if (finduser(e) != -1) return 2;
    strcpy(email[usercount], e);
    strcpy(password[usercount], p);
    strcpy(shop[usercount], s);
    usercount++;
    return saveusers() ? 0 : 3;
}

/* Usage (called by server.js):
   auth signup <email> <password> <shop name>
   auth login  <email> <password>               */
int main(int argc, char *argv[]) {
    loaduser();
    if (argc == 5 && strcmp(argv[1], "signup") == 0) {
        switch (createAccount(argv[2], argv[3], argv[4])) {
            case 0: printf("{\"ok\":true,\"message\":\"Shop registered. You can log in now.\"}\n"); break;
            case 1: printf("{\"ok\":false,\"message\":\"No more shops can be added.\"}\n"); break;
            case 2: printf("{\"ok\":false,\"message\":\"This email is already registered.\"}\n"); break;
            case 4: printf("{\"ok\":false,\"message\":\"Invalid shop name, email or password.\"}\n"); break;
            default: printf("{\"ok\":false,\"message\":\"Could not save the account.\"}\n");
        }
    } else if (argc == 4 && strcmp(argv[1], "login") == 0) {
        int i = finduser(argv[2]);
        if (i == -1) printf("{\"ok\":false,\"message\":\"No account found. Sign up first.\"}\n");
        else if (strcmp(password[i], argv[3]) != 0) printf("{\"ok\":false,\"message\":\"Wrong password. Try again.\"}\n");
        else printf("{\"ok\":true,\"shop\":\"%s\"}\n", shop[i]);
    } else {
        printf("{\"ok\":false,\"message\":\"Run this program through server.js\"}\n");
    }
    return 0;
}
