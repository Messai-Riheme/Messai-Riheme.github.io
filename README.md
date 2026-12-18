# Rihem Messai — Portfolio

Personal portfolio of **Rihem Messai**, Computer Engineering student at ISIMS Sfax (Tunisia), prepared for the ISIMS AI-ENGAGE 2026–2027 applied AI program.

**Live site:** https://messai-riheme.github.io/

## Contents
Hero, About, Education, Experience, Projects (Med-VQA, Breast Cancer Prediction, Client Performance BI & ML, CPG Industrial Analytics & Decision Support Dashboard, OliveRaR, DevSecOps pipeline, EventlyManager), Skills, Certifications & activities, Contact, downloadable CV.

All screenshots come from the real applications, notebooks or demo recordings; every result shown comes from the linked public repositories.

## Live demos (all in the browser, no server)
- **Breast cancer model**: the trained scikit-learn SVM from [breast-cancer-prediction](https://github.com/Messai-Riheme/breast-cancer-prediction), exported to `assets/data/svm_model.json` and run by `assets/js/svm.js` (same class as scikit-learn on all 114 test samples, probabilities within 0.0002).
- **ML workflow**: step-by-step pipeline with the real comparison metrics and permutation importances.
- **Med-VQA explorer**: interactive architecture walkthrough and verified results; no live inference (weights not distributed).
- **BI dashboard**: filters, KPIs and charts on the published synthetic data of [client-performance-bi-ml](https://github.com/Messai-Riheme/client-performance-bi-ml).

## Stack
HTML, CSS and JavaScript, no build step, no tracking. Animations with GSAP + ScrollTrigger (GreenSock standard no-charge licence) and Lenis (MIT), served from `assets/vendor/`. Respects "reduce motion". Hosted for free on GitHub Pages.

```
index.html            page content
assets/css/style.css  styles (dark theme, responsive)
assets/js/main.js     navigation, animations, tabs, screenshot viewer
assets/js/demos.js    interactive demos
assets/js/svm.js      in-browser SVM inference
assets/data/          exported model and synthetic BI data
assets/vendor/        GSAP, ScrollTrigger, Lenis
assets/img/           photo and project screenshots (WebP)
assets/cv/            CV (PDF)
404.html, favicon.svg
```

## Run locally
```bash
python -m http.server 8000
# then open http://localhost:8000
```

## Update the site
Edit the files, then:
```bash
git add -A
git commit -m "Update portfolio"
git push
```
GitHub Pages republishes automatically within a minute or two.

© Rihem Messai. All rights reserved.
