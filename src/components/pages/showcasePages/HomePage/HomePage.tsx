import { generatePath, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import classes from './HomePage.module.css';
import Section from '../../../layouts/showcaseLayouts/Section/Section';
import { AppDispatch, RootState } from '../../../../store/store';
import ProductCard from '../../../showcase/ProductCard/ProductCard';
import { Product } from '../../../../types/common';
import { wishListHandler } from '../../../../store/UserSlice';
import { PATHS } from '../../../../constants/routes';
import DeliveryIcon from '../../../UI/icons/DeliveryIcon/DeliveryIcon';
import CheckIcon from '../../../UI/icons/CheckIcon/CheckIcon';
import OrderIcon from '../../../UI/icons/OrderIcon/OrderIcon';
import fallbackHero from '../../../../assets/logo.png';

const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();

  const { products } = useSelector((state: RootState) => state.product);
  const { categories } = useSelector((state: RootState) => state.category);
  const { wishlist, isAuthenticated } = useSelector((state: RootState) => state.user);

  const discountedProducts = products.filter((p) => p.discount);
  const featuredProducts = (discountedProducts.length > 0 ? discountedProducts : products).slice(0, 8);
  const newArrivals = products.slice(0, 4);
  const popularCategories = categories.slice(0, 4);
  const topCategories = categories.slice(0, 11);
  const dealProducts = discountedProducts.slice(0, 6);

  const heroImage = products.find((p) => Boolean(p.image))?.image || fallbackHero;
  const bannerImage =
    'https://png.pngtree.com/thumb_back/fh260/background/20221120/pngtree-vintage-mens-apparel-on-wooden-backdrop-men-concept-style-photo-image_27202826.jpg';

  const goToCatalog = () => {
    const firstCategory = categories[0];
    if (!firstCategory) return;
    navigate(generatePath(`${PATHS.showcase}/:url`, { url: firstCategory.url }));
  };

  const goToSell = () => {
    navigate(isAuthenticated ? PATHS.profile : PATHS.login);
  };

  const handleWishlist = (id: Product['id']) => {
    const isWished = wishlist.includes(id);
    dispatch(wishListHandler({ id, isWished }));
  };

  return (
    <Section>
      <>
        <div className={classes.page}>
          <div className={classes.topGrid}>
            <div className={classes.sidebar}>
              <div className={classes.sidebarTitle}>Категории</div>
              <div className={classes.sidebarList}>
                {topCategories.map((category) => (
                  <button
                    key={category.id}
                    className={classes.sidebarItem}
                    onClick={() => navigate(generatePath(`${PATHS.showcase}/:url`, { url: category.url }))}
                    type="button"
                  >
                    {category.name}
                  </button>
                ))}
              </div>
              <button className={classes.sidebarAll} onClick={goToCatalog} type="button">
                Все категории
              </button>
            </div>

            <div className={classes.banner}>
              <img className={classes.bannerImage} src={bannerImage} alt="" />
              <div className={classes.bannerOverlay} />
              <div className={classes.bannerContent}>
                <div className={classes.bannerBadge}>TrendMarket</div>
                <div className={classes.bannerTitle}>Трендовые вещи каждый день</div>
                <div className={classes.bannerSubtitle}>Покупай выгодно. Продавай быстро.</div>

                <div className={classes.bannerActions}>
                  <button className={classes.primaryBtn} onClick={goToCatalog} type="button">
                    В магазин
                  </button>
                  <button className={classes.secondaryBtn} onClick={goToSell} type="button">
                    Продать
                  </button>
                </div>

                <div className={classes.quickStats}>
                  <div className={classes.quickStat}>Товаров: {products.length}</div>
                  <div className={classes.quickStat}>Категорий: {categories.length}</div>
                  <div className={classes.quickStat}>Скидок: {discountedProducts.length}</div>
                </div>
              </div>
            </div>

            <div className={classes.rightRail}>
              <div className={classes.userCard}>
                <div className={classes.userTitle}>{isAuthenticated ? 'Личный кабинет' : 'Добро пожаловать'}</div>
                <div className={classes.userText}>
                  {isAuthenticated
                    ? 'Проверь заказы, избранное и купоны'
                    : 'Войдите, чтобы сохранять избранное и покупать быстрее'}
                </div>
                <button
                  className={classes.primaryBtn}
                  onClick={() => navigate(isAuthenticated ? PATHS.profile : PATHS.login)}
                  type="button"
                >
                  {isAuthenticated ? 'Открыть профиль' : 'Войти'}
                </button>
              </div>

              <button className={classes.promoTile} onClick={goToCatalog} type="button">
                <div className={classes.promoTitle}>Скидки дня</div>
                <div className={classes.promoText}>{discountedProducts.length} товаров со скидкой</div>
                <div className={classes.promoHint}>Смотреть</div>
              </button>

              <button className={classes.promoTile} onClick={goToSell} type="button">
                <div className={classes.promoTitle}>Продай и заработай</div>
                <div className={classes.promoText}>Размести объявление за 1 минуту</div>
                <div className={classes.promoHint}>Начать</div>
              </button>
            </div>
          </div>

        <div className={classes.benefits}>
          <div className={classes.benefitItem}>
            <div className={classes.benefitIcon}>
              <CheckIcon width={22} height={22} fill="#ff6a00" />
            </div>
            <div className={classes.benefitText}>
              <div className={classes.benefitTitle}>Безопасные сделки</div>
              <div className={classes.benefitDesc}>Гарантия безопасных покупок</div>
            </div>
          </div>

          <div className={classes.benefitItem}>
            <div className={classes.benefitIcon}>
              <DeliveryIcon width={22} height={22} fill="#ff6a00" />
            </div>
            <div className={classes.benefitText}>
              <div className={classes.benefitTitle}>Быстрая доставка</div>
              <div className={classes.benefitDesc}>Оперативная отправка заказов</div>
            </div>
          </div>

          <div className={classes.benefitItem}>
            <div className={classes.benefitIcon}>
              <span className={classes.benefitIconInner}>
                <OrderIcon width={22} height={22} />
              </span>
            </div>
            <div className={classes.benefitText}>
              <div className={classes.benefitTitle}>Поддержка 24/7</div>
              <div className={classes.benefitDesc}>Пишем в любое время</div>
            </div>
          </div>
        </div>

        {dealProducts.length > 0 && (
          <div className={classes.deals}>
            <div className={classes.sectionHeaderRow}>
              <h2 className={classes.sectionTitle}>Суперцены</h2>
              <button className={classes.linkBtn} onClick={goToCatalog} type="button">
                Смотреть все
              </button>
            </div>
            <ul className={classes.dealsGrid}>
              {dealProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  name={product.name}
                  price={product.price}
                  image={product.image}
                  discount={product.discount}
                  brand={product.brand}
                  category={product.category}
                  onWishlistClick={() => handleWishlist(product.id)}
                  isAddedToWishlist={wishlist.includes(product.id)}
                  id={product.id}
                />
              ))}
            </ul>
          </div>
        )}

        <div className={classes.sectionHeaderRow}>
          <h2 className={classes.sectionTitle}>Популярные категории</h2>
        </div>
        <div className={classes.categoriesGrid}>
          {popularCategories.map((category) => {
            const categoryImage =
              products.find((p) => p.category.url === category.url && Boolean(p.image))?.image || heroImage;

            return (
              <button
                key={category.id}
                className={classes.categoryTile}
                onClick={() => navigate(generatePath(`${PATHS.showcase}/:url`, { url: category.url }))}
                type="button"
              >
                <img className={classes.categoryTileImage} src={categoryImage} alt="" />
                <div className={classes.categoryTileOverlay} />
                <div className={classes.categoryTileTitle}>{category.name}</div>
              </button>
            );
          })}
        </div>

        <div id="home-offers" className={classes.offers}>
          <div className={classes.sectionHeaderRow}>
            <h2 className={classes.sectionTitle}>Новые поступления</h2>
            <button className={classes.linkBtn} onClick={goToCatalog} type="button">
              Смотреть все
            </button>
          </div>

          <ul className={classes.productsGrid}>
            {newArrivals.map((product) => (
              <ProductCard
                key={product.id}
                name={product.name}
                price={product.price}
                image={product.image}
                discount={product.discount}
                brand={product.brand}
                category={product.category}
                onWishlistClick={() => handleWishlist(product.id)}
                isAddedToWishlist={wishlist.includes(product.id)}
                id={product.id}
              />
            ))}
          </ul>
        </div>

        <div className={classes.sectionHeaderRow}>
          <h2 className={classes.sectionTitle}>Рекомендуем</h2>
        </div>
        <ul className={classes.productsGrid}>
          {featuredProducts.map((product) => (
            <ProductCard
              key={product.id}
              name={product.name}
              price={product.price}
              image={product.image}
              discount={product.discount}
              brand={product.brand}
              category={product.category}
              onWishlistClick={() => handleWishlist(product.id)}
              isAddedToWishlist={wishlist.includes(product.id)}
              id={product.id}
            />
          ))}
        </ul>
        </div>
      </>
    </Section>
  );
};

export default HomePage;
