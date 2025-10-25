# Гра "Козацький бізнес" (Kosak Business Game)

Проєкт смарт-контрактів для гри "Козацький бізнес", реалізований в рамках тестового завдання для НаУКМА від WhiteBIT.

## Архітектура та Контракти

Цей проєкт використовує архітектуру на основі ролей `AccessControl` від OpenZeppelin для безпечного керування дозволами.

| Контракт | Назва файлу | Призначення |
| :--- | :--- | :--- |
| **KozakToken (ERC-20)** | `KozakToken.sol` | Ігрова валюта. Мінт (`MINTER_ROLE`) доступний лише для `KozakMarketplace`. |
| **KozakResourceNFT (ERC-1155)** | `KozakResourceNFT.sol` | Базові ресурси (Дерево, Залізо тощо). Мінт/спалення (`OPERATOR_ROLE`) доступні лише для `KozakCrafting`. |
| **KozakItemNFT (ERC-721)** | `KozakItemNFT.sol` | Унікальні предмети (Шабля, Посох). Мінт (`MINTER_ROLE`) доступний лише для `KozakCrafting`. Спалення (`BURNER_ROLE`) доступне лише для `KozakMarketplace`. |
| **KozakCrafting** | `KozakCrafting.sol` | Контракт для пошуку ресурсів (`searchResources`) та створення предметів (`craftItem`). |
| **KozakMarketplace** | `KozakMarketplace.sol` | Дозволяє гравцям продавати `KozakItemNFT` за `KozakToken`. |

---

## Адреси задеплоєних контрактів (Whitechain Testnet)

*Примітка: Замініть `0x...` на реальні адреси після деплою.*

| Контракт | Адреса в Whitechain Testnet |
| :--- | :--- |
| **KozakToken (KOZAK)** | `0x...` |
| **KozakResourceNFT** | `0x...` |
| **KozakItemNFT (KITEM)** | `0x...` |
| **KozakCrafting** | `0x...` |
| **KozakMarketplace** | `0x...` |
| **Власник (Admin)** | `0x...` |

---

## Інструкції з Деплою (Hardhat + TypeScript)

### 1. Встановлення
Встановіть [Node.js](https://nodejs.org/) (v18+).
Клонуйте репозиторій та встановіть залежності:
```bash
git clone <your-repo-url>
cd <your-repo-folder>
npm install