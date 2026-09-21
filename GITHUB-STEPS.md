# GitHub — step by step

Repository suggestion: `artau-renovation`

## 1. Extract the ZIP on the PC
Extract `ARTAU-PAINTING-RENOVATION-FULL.zip` somewhere easy, such as Downloads.

## 2. Open it in VS Code
VS Code → File → Open Folder → choose `ARTAU-PAINTING-RENOVATION-FULL`.

## 3. Open the terminal
VS Code → Terminal → New Terminal.

## 4. Check Git
```bash
git --version
```

## 5. Create a GitHub repository
On GitHub create a new repository named `artau-renovation`.
Private is fine. Do not add a README or .gitignore on GitHub.

## 6. Initialise and commit
```bash
git init
git add .
git commit -m "Initial ARTAU website"
git branch -M main
```

## 7. Connect GitHub
Copy the HTTPS repository URL from GitHub's green **Code** button, then:
```bash
git remote add origin https://github.com/YOUR-USERNAME/artau-renovation.git
git push -u origin main
```

## 8. Future updates
Whenever you change the website:
```bash
git add .
git commit -m "Describe the update"
git push
```
Hostinger can automatically redeploy after each push.
