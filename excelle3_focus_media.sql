-- phpMyAdmin SQL Dump
-- version 5.2.2
-- https://www.phpmyadmin.net/
--
-- Gazdă: localhost:3306
-- Timp de generare: sept. 30, 2025 la 08:05 PM
-- Versiune server: 11.4.8-MariaDB-cll-lve
-- Versiune PHP: 8.4.11

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Bază de date: `excelle3_focus_media`
--

-- --------------------------------------------------------

--
-- Structură tabel pentru tabel `activity_logs`
--

CREATE TABLE `activity_logs` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `action` varchar(100) NOT NULL,
  `entity_type` varchar(50) NOT NULL,
  `entity_id` int(11) NOT NULL,
  `old_values` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`old_values`)),
  `new_values` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`new_values`)),
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Eliminarea datelor din tabel `activity_logs`
--

INSERT INTO `activity_logs` (`id`, `user_id`, `action`, `entity_type`, `entity_id`, `old_values`, `new_values`, `ip_address`, `user_agent`, `created_at`) VALUES
(1, 2, 'CREATE_USER', 'users', 8, NULL, '{\"role\": \"vanzator\", \"username\": \"muncioiu\"}', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:142.0) Gecko/20100101 Firefox/142.0', '2025-08-29 21:05:15'),
(2, 2, 'CREATE_RESERVATION', 'rezervari', 76, NULL, '{\"suma\": 2112, \"loc_id\": 33, \"campaign\": \"sdaads\", \"data_end\": \"2025-09-07\", \"client_id\": 1, \"data_start\": \"2025-09-03\", \"observatii\": \"dsad\"}', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:142.0) Gecko/20100101 Firefox/142.0', '2025-09-02 12:07:40'),
(3, 2, 'CREATE_RESERVATION', 'rezervari', 77, NULL, '{\"suma\": 2112, \"loc_id\": 29, \"campaign\": \"asdads\", \"data_end\": \"2025-09-19\", \"client_id\": 1, \"data_start\": \"2025-09-03\", \"observatii\": \"ds\"}', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:142.0) Gecko/20100101 Firefox/142.0', '2025-09-02 12:12:35'),
(4, 2, 'CREATE_RESERVATION', 'rezervari', 78, NULL, '{\"suma\": 444, \"loc_id\": 29, \"campaign\": \"adads\", \"data_end\": \"2025-09-23\", \"client_id\": 1, \"data_start\": \"2025-09-03\", \"observatii\": \"\"}', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:142.0) Gecko/20100101 Firefox/142.0', '2025-09-02 12:14:01'),
(5, 2, 'update', 'locations', 18, '{\"id\": 18, \"gps\": null, \"sqm\": null, \"city\": null, \"code\": null, \"face\": \"Fața A\", \"grup\": null, \"size\": null, \"type\": null, \"client\": null, \"county\": null, \"status\": \"Disponibil\", \"address\": null, \"data_end\": null, \"ratecard\": null, \"client_id\": null, \"is_mobile\": 0, \"parent_id\": null, \"data_start\": null, \"observatii\": null, \"photo_link\": null, \"rental_fee\": 0, \"illumination\": null, \"pret_flotant\": null, \"pret_vanzare\": null, \"decoration_cost\": null, \"last_modified_by_id\": null, \"modification_reason\": null}', '{\"sqm\": 12, \"city\": \"craiova\", \"county\": \"dolj\", \"status\": \"disponibil\", \"address\": \"sadasd\", \"rental_fee\": 2120}', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:142.0) Gecko/20100101 Firefox/142.0', '2025-09-06 18:39:53'),
(6, 2, 'update', 'locations', 18, '{\"id\": 18, \"gps\": null, \"sqm\": 12, \"city\": \"craiova\", \"code\": null, \"face\": \"Fața A\", \"grup\": null, \"size\": null, \"type\": null, \"client\": null, \"county\": \"dolj\", \"status\": \"disponibil\", \"address\": \"sadasd\", \"data_end\": null, \"ratecard\": null, \"client_id\": null, \"is_mobile\": 0, \"parent_id\": null, \"data_start\": null, \"observatii\": null, \"photo_link\": null, \"rental_fee\": 0, \"illumination\": null, \"pret_flotant\": null, \"pret_vanzare\": 2120, \"decoration_cost\": null, \"last_modified_by_id\": null, \"modification_reason\": null}', '{\"sqm\": 15, \"city\": \" Craiova\", \"county\": \"dolj\", \"status\": \"disponibil\", \"address\": \"sadasd, craiova, dolj\"}', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:142.0) Gecko/20100101 Firefox/142.0', '2025-09-06 18:40:22'),
(7, 2, 'update', 'locations', 18, '{\"id\": 18, \"gps\": null, \"sqm\": 15, \"city\": \" Craiova\", \"code\": null, \"face\": \"Fața A\", \"grup\": null, \"size\": null, \"type\": null, \"client\": null, \"county\": \"dolj\", \"status\": \"disponibil\", \"address\": \"sadasd, craiova, dolj\", \"data_end\": null, \"ratecard\": null, \"client_id\": null, \"is_mobile\": 0, \"parent_id\": null, \"data_start\": null, \"observatii\": null, \"photo_link\": null, \"rental_fee\": 0, \"illumination\": null, \"pret_flotant\": null, \"pret_vanzare\": 2120, \"decoration_cost\": null, \"last_modified_by_id\": null, \"modification_reason\": null}', '{\"sqm\": 15, \"city\": \"Craiova\", \"county\": \"Dolj\", \"status\": \"disponibil\", \"address\": \"sadasd, craiova, dolj,  Craiova, dolj\"}', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:142.0) Gecko/20100101 Firefox/142.0', '2025-09-06 19:09:31'),
(8, 2, 'update', 'locations', 18, '{\"id\": 18, \"gps\": null, \"sqm\": 15, \"city\": \"Craiova\", \"code\": null, \"face\": \"Fața A\", \"grup\": null, \"size\": null, \"type\": null, \"client\": null, \"county\": \"Dolj\", \"status\": \"disponibil\", \"address\": \"sadasd, craiova, dolj,  Craiova, dolj\", \"data_end\": null, \"ratecard\": null, \"client_id\": null, \"is_mobile\": 0, \"parent_id\": null, \"data_start\": null, \"observatii\": null, \"photo_link\": null, \"rental_fee\": 0, \"illumination\": null, \"pret_flotant\": null, \"pret_vanzare\": 2120, \"decoration_cost\": null, \"last_modified_by_id\": null, \"modification_reason\": null}', '{\"sqm\": 15, \"city\": \"Craiova\", \"county\": \"Dolj\", \"status\": \"disponibil\", \"address\": \"sadasd, craiova, dolj,  Craiova, dolj, Craiova, Dolj\", \"photo_link\": \"uploads/locations/location_68bc919d5b9b4_1757188509.png\"}', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:142.0) Gecko/20100101 Firefox/142.0', '2025-09-06 19:55:24'),
(9, 2, 'create', 'client_documents', 1, NULL, '{\"client_id\": \"3\", \"document_name\": \"dummy.pdf\", \"document_type\": \"contract\"}', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36', '2025-09-15 13:07:46'),
(10, 2, 'update', 'locations', 18, '{\"id\": 18, \"gps\": null, \"sqm\": 15, \"city\": \"Craiova\", \"code\": null, \"face\": \"Fața A\", \"grup\": null, \"size\": null, \"type\": null, \"client\": null, \"county\": \"Dolj\", \"status\": \"disponibil\", \"address\": \"sadasd, craiova, dolj,  Craiova, dolj, Craiova, Dolj\", \"data_end\": null, \"ratecard\": null, \"client_id\": null, \"is_mobile\": 0, \"parent_id\": null, \"data_start\": null, \"observatii\": null, \"photo_link\": \"uploads/locations/location_68bc919d5b9b4_1757188509.png\", \"rental_fee\": 0, \"illumination\": null, \"pret_flotant\": null, \"pret_vanzare\": 2120, \"decoration_cost\": null, \"last_modified_by_id\": null, \"modification_reason\": null}', '{\"gps\": \"44.323931, 23.799140\", \"sqm\": 15, \"city\": \"Craiova\", \"face\": \"Fața A\", \"size\": \"5 x 3 \", \"county\": \"Dolj\", \"status\": \"disponibil\", \"address\": \"sadasd, craiova, dolj,  Craiova, dolj, Craiova, Dolj, Craiova, Dolj\", \"is_mobile\": 0, \"photo_link\": \"uploads/locations/location_68bc919d5b9b4_1757188509.png\", \"illumination\": \"Nu\", \"pret_vanzare\": 2120}', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36', '2025-09-15 13:15:57'),
(11, 2, 'update', 'locations', 18, '{\"id\": 18, \"gps\": null, \"sqm\": 15, \"city\": \"Craiova\", \"code\": null, \"face\": \"Fața A\", \"grup\": null, \"size\": null, \"type\": null, \"client\": null, \"county\": \"Dolj\", \"status\": \"disponibil\", \"address\": \"sadasd, craiova, dolj,  Craiova, dolj, Craiova, Dolj, Craiova, Dolj\", \"data_end\": null, \"ratecard\": null, \"client_id\": null, \"is_mobile\": 0, \"parent_id\": null, \"data_start\": null, \"observatii\": null, \"photo_link\": \"uploads/locations/location_68bc919d5b9b4_1757188509.png\", \"rental_fee\": 0, \"illumination\": null, \"pret_flotant\": null, \"pret_vanzare\": 2120, \"decoration_cost\": null, \"last_modified_by_id\": null, \"modification_reason\": null}', '{\"gps\": \"44.323931, 23.799140\", \"sqm\": 15, \"city\": \"Craiova\", \"face\": \"Fața A\", \"size\": \"5 x 3\", \"county\": \"Dolj\", \"status\": \"disponibil\", \"address\": \"sadasd, craiova, dolj,  Craiova, dolj, Craiova, Dolj, Craiova, Dolj, Craiova, Dolj\", \"is_mobile\": 0, \"photo_link\": \"uploads/locations/location_68bc919d5b9b4_1757188509.png\", \"illumination\": \"Nu\", \"pret_vanzare\": 2120}', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36', '2025-09-15 13:25:05'),
(12, 2, 'create', 'locations', 95, NULL, '{\"city\":\"test\",\"address\":\"test\",\"county\":\"test\",\"sqm\":15,\"status\":\"disponibil\",\"type\":\"test\",\"gps\":\"44.245, 44.245\",\"code\":\"123132\",\"size\":\"3 x 5 \",\"illumination\":\"Nu\",\"face\":\"Fa\\u021ba A\",\"is_mobile\":0}', '86.126.179.1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36', '2025-09-15 16:30:40'),
(13, 2, 'create', 'locations', 96, NULL, '{\"city\":\"testestest\",\"address\":\"teastaatea\",\"county\":\"teatet\",\"sqm\":54,\"ratecard\":1000,\"pret_vanzare\":1000,\"pret_flotant\":1000,\"status\":\"disponibil\",\"grup\":\"CENTURA BUCURESTI\",\"size\":\"18x3\",\"illumination\":\"Nu\",\"face\":\"Fa\\u021ba A\",\"is_mobile\":0}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-22 12:19:20'),
(14, 1, 'create', 'locations', 97, NULL, '{\"city\":\"test\",\"address\":\"adsads\",\"county\":\"test\",\"sqm\":15,\"ratecard\":17,\"pret_vanzare\":10,\"pret_flotant\":10,\"status\":\"disponibil\",\"type\":\"teswt\",\"grup\":\"CENTURA BUCURESTI\",\"code\":\"rtest\",\"size\":\"3 x 5\",\"illumination\":\"Nu\",\"face\":\"Fa\\u021ba A\",\"is_mobile\":0}', '188.26.101.33', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:142.0) Gecko/20100101 Firefox/142.0', '2025-09-22 12:26:30'),
(15, 2, 'CREATE_USER', 'users', 14, NULL, '{\"username\":\"Nicola Edward\",\"role\":\"admin\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-22 12:30:01'),
(16, 14, 'delete', 'locations', 96, '{\"id\":96,\"city\":\"testestest\",\"county\":\"teatet\",\"address\":\"teastaatea\",\"type\":null,\"gps\":null,\"code\":null,\"size\":\"18x3\",\"photo_link\":null,\"sqm\":54,\"illumination\":\"Nu\",\"ratecard\":1000,\"pret_vanzare\":1000,\"pret_flotant\":1000,\"decoration_cost\":null,\"observatii\":null,\"status\":\"disponibil\",\"client\":null,\"client_id\":null,\"data_start\":null,\"data_end\":null,\"grup\":null,\"face\":\"Fa\\u021ba A\",\"is_mobile\":0,\"parent_id\":null,\"rental_fee\":0,\"last_modified_by_id\":null,\"modification_reason\":null}', NULL, '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 07:41:54'),
(17, 14, 'delete', 'locations', 97, '{\"id\":97,\"city\":\"test\",\"county\":\"test\",\"address\":\"adsads\",\"type\":\"teswt\",\"gps\":null,\"code\":\"rtest\",\"size\":\"3 x 5\",\"photo_link\":null,\"sqm\":15,\"illumination\":\"Nu\",\"ratecard\":17,\"pret_vanzare\":10,\"pret_flotant\":10,\"decoration_cost\":null,\"observatii\":null,\"status\":\"disponibil\",\"client\":null,\"client_id\":null,\"data_start\":null,\"data_end\":null,\"grup\":null,\"face\":\"Fa\\u021ba A\",\"is_mobile\":0,\"parent_id\":null,\"rental_fee\":0,\"last_modified_by_id\":null,\"modification_reason\":null}', NULL, '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 07:41:57'),
(18, 14, 'create', 'locations', 98, NULL, '{\"name\":\"rtes\",\"city\":\"asaa\",\"address\":\"sss\",\"county\":\"ggg\",\"sqm\":15,\"capacity\":0,\"ratecard\":0,\"pret_vanzare\":0,\"pret_flotant\":0,\"pret\":0,\"status\":\"disponibil\",\"observatii\":\"\",\"type\":\"\",\"photo_link\":\"\",\"gps\":\"\",\"code\":\"\",\"size\":\"3x5\",\"illumination\":0,\"face\":\"A\",\"is_mobile\":0,\"decoration_cost\":0,\"material\":\"Blockout\",\"tip_suport\":\"\",\"grup\":\"\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 08:01:30'),
(19, 14, 'update', 'locations', 98, '{\"id\":98,\"city\":\"asaa\",\"county\":\"ggg\",\"address\":\"sss\",\"type\":\"\",\"gps\":\"\",\"code\":\"\",\"size\":\"3x5\",\"photo_link\":\"\",\"sqm\":15,\"illumination\":\"0\",\"ratecard\":0,\"pret_vanzare\":0,\"pret_flotant\":0,\"decoration_cost\":0,\"observatii\":\"\",\"status\":\"disponibil\",\"client\":null,\"client_id\":null,\"data_start\":null,\"data_end\":null,\"grup\":\"\",\"face\":\"A\",\"is_mobile\":0,\"parent_id\":null,\"rental_fee\":0,\"last_modified_by_id\":null,\"modification_reason\":null}', '{\"name\":\"asaa - sss\",\"city\":\"asaa\",\"address\":\"sss, asaa, ggg\",\"county\":\"ggg\",\"sqm\":15,\"capacity\":15,\"ratecard\":0,\"pret_vanzare\":0,\"pret_flotant\":0,\"pret\":0,\"status\":\"disponibil\",\"observatii\":\"\",\"type\":\"\",\"photo_link\":\"\",\"gps\":\"44.43764793385853,26.10291821347415\",\"code\":\"\",\"size\":\"3x5\",\"illumination\":0,\"face\":\"A\",\"is_mobile\":0,\"decoration_cost\":0,\"material\":\"Blockout\",\"tip_suport\":\"\",\"grup\":\"\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 08:02:53'),
(20, 14, 'update', 'locations', 98, '{\"id\":98,\"city\":\"asaa\",\"county\":\"ggg\",\"address\":\"sss, asaa, ggg\",\"type\":\"\",\"gps\":\"44.43764793385853,26.10291821347415\",\"code\":\"\",\"size\":\"3x5\",\"photo_link\":\"\",\"sqm\":15,\"illumination\":\"0\",\"ratecard\":0,\"pret_vanzare\":0,\"pret_flotant\":0,\"decoration_cost\":0,\"observatii\":\"\",\"status\":\"disponibil\",\"client\":null,\"client_id\":null,\"data_start\":null,\"data_end\":null,\"grup\":\"\",\"face\":\"A\",\"is_mobile\":0,\"parent_id\":null,\"rental_fee\":0,\"last_modified_by_id\":null,\"modification_reason\":null}', '{\"name\":\"asaa - sss, asaa, ggg\",\"city\":\"asaa\",\"address\":\"sss, asaa, ggg, asaa, ggg\",\"county\":\"ggg\",\"sqm\":15,\"capacity\":15,\"ratecard\":0,\"pret_vanzare\":0,\"pret_flotant\":0,\"pret\":0,\"status\":\"disponibil\",\"observatii\":\"\",\"type\":\"\",\"photo_link\":\"\",\"gps\":\"44.43764793385853,26.10291821347415\",\"code\":\"\",\"size\":\"3x5\",\"illumination\":0,\"face\":\"A\",\"is_mobile\":0,\"decoration_cost\":1,\"material\":\"Blockout\",\"tip_suport\":\"\",\"grup\":\"\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 08:03:26'),
(21, 14, 'CREATE_RESERVATION', 'rezervari', 79, NULL, '{\"client_id\":3,\"loc_id\":98,\"data_start\":\"2025-09-25\",\"data_end\":\"2025-09-29\",\"suma\":0,\"campaign\":\"da\",\"observatii\":\"\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 08:18:53'),
(22, 14, 'update', 'locations', 98, '{\"id\":98,\"city\":\"asaa\",\"county\":\"ggg\",\"address\":\"sss, asaa, ggg, asaa, ggg\",\"type\":\"\",\"gps\":\"44.43764793385853,26.10291821347415\",\"code\":\"\",\"size\":\"3x5\",\"photo_link\":\"\",\"sqm\":15,\"illumination\":\"0\",\"ratecard\":0,\"pret_vanzare\":0,\"pret_flotant\":0,\"decoration_cost\":1,\"observatii\":\"\",\"status\":\"disponibil\",\"client\":null,\"client_id\":null,\"data_start\":null,\"data_end\":null,\"grup\":\"\",\"face\":\"A\",\"is_mobile\":0,\"parent_id\":null,\"rental_fee\":0,\"last_modified_by_id\":null,\"modification_reason\":null}', '{\"status\":\"rezervat\",\"illumination\":0,\"is_mobile\":0,\"decoration_cost\":0}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 08:18:53'),
(23, 14, 'update', 'locations', 98, '{\"id\":98,\"city\":\"asaa\",\"county\":\"ggg\",\"address\":\"sss, asaa, ggg, asaa, ggg\",\"type\":\"\",\"gps\":\"44.43764793385853,26.10291821347415\",\"code\":\"\",\"size\":\"3x5\",\"photo_link\":\"\",\"sqm\":15,\"illumination\":\"0\",\"ratecard\":0,\"pret_vanzare\":0,\"pret_flotant\":0,\"decoration_cost\":0,\"observatii\":\"\",\"status\":\"rezervat\",\"client\":null,\"client_id\":null,\"data_start\":null,\"data_end\":null,\"grup\":\"\",\"face\":\"A\",\"is_mobile\":0,\"parent_id\":null,\"rental_fee\":0,\"last_modified_by_id\":null,\"modification_reason\":null}', '{\"name\":\"asaa - sss, asaa, ggg, asaa, ggg\",\"city\":\"asaa\",\"address\":\"sss, asaa, ggg, asaa, ggg, asaa, ggg\",\"county\":\"ggg\",\"sqm\":15,\"capacity\":15,\"ratecard\":100000,\"pret_vanzare\":0,\"pret_flotant\":0,\"pret\":100000,\"status\":\"rezervat\",\"observatii\":\"\",\"type\":\"\",\"photo_link\":\"\",\"gps\":\"44.43764793385853,26.10291821347415\",\"code\":\"\",\"size\":\"3x5\",\"illumination\":0,\"face\":\"A\",\"is_mobile\":0,\"decoration_cost\":0,\"material\":\"Blockout\",\"tip_suport\":\"\",\"grup\":\"\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 08:19:32'),
(24, 14, 'update', 'locations', 98, '{\"id\":98,\"city\":\"asaa\",\"county\":\"ggg\",\"address\":\"sss, asaa, ggg, asaa, ggg, asaa, ggg\",\"type\":\"\",\"gps\":\"44.43764793385853,26.10291821347415\",\"code\":\"\",\"size\":\"3x5\",\"photo_link\":\"\",\"sqm\":15,\"illumination\":\"0\",\"ratecard\":100000,\"pret_vanzare\":0,\"pret_flotant\":0,\"decoration_cost\":0,\"observatii\":\"\",\"status\":\"rezervat\",\"client\":null,\"client_id\":null,\"data_start\":null,\"data_end\":null,\"grup\":\"\",\"face\":\"A\",\"is_mobile\":0,\"parent_id\":null,\"rental_fee\":0,\"last_modified_by_id\":null,\"modification_reason\":null}', '{\"status\":\"disponibil\",\"illumination\":0,\"is_mobile\":0,\"decoration_cost\":0}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 08:21:33'),
(25, 14, 'create', 'locations', 99, NULL, '{\"name\":\"easta\",\"city\":\"adada\",\"address\":\"dafgaf\",\"county\":\"adada\",\"sqm\":15,\"capacity\":0,\"ratecard\":0,\"pret_vanzare\":0,\"pret_flotant\":0,\"pret\":0,\"status\":\"disponibil\",\"observatii\":\"\",\"type\":\"da\",\"photo_link\":\"\",\"gps\":\"\",\"code\":\"\",\"size\":\"3x5\",\"illumination\":0,\"face\":\"A\",\"is_mobile\":0,\"decoration_cost\":0,\"material\":\"Blockout\",\"tip_suport\":\"\",\"grup\":\"\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 08:22:28'),
(26, 14, 'delete', 'locations', 98, '{\"id\":98,\"city\":\"asaa\",\"county\":\"ggg\",\"address\":\"sss, asaa, ggg, asaa, ggg, asaa, ggg\",\"type\":\"\",\"gps\":\"44.43764793385853,26.10291821347415\",\"code\":\"\",\"size\":\"3x5\",\"photo_link\":\"\",\"sqm\":15,\"illumination\":\"0\",\"ratecard\":100000,\"pret_vanzare\":0,\"pret_flotant\":0,\"decoration_cost\":0,\"observatii\":\"\",\"status\":\"disponibil\",\"client\":null,\"client_id\":null,\"data_start\":null,\"data_end\":null,\"grup\":\"\",\"face\":\"A\",\"is_mobile\":0,\"parent_id\":null,\"rental_fee\":0,\"last_modified_by_id\":null,\"modification_reason\":null}', NULL, '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 08:28:25'),
(27, 14, 'update', 'locations', 99, '{\"id\":99,\"city\":\"adada\",\"county\":\"adada\",\"address\":\"dafgaf\",\"type\":\"da\",\"gps\":\"\",\"code\":\"\",\"size\":\"3x5\",\"photo_link\":\"\",\"sqm\":15,\"illumination\":\"0\",\"ratecard\":0,\"pret_vanzare\":0,\"pret_flotant\":0,\"decoration_cost\":0,\"observatii\":\"\",\"status\":\"disponibil\",\"client\":null,\"client_id\":null,\"data_start\":null,\"data_end\":null,\"grup\":\"\",\"face\":\"A\",\"is_mobile\":0,\"parent_id\":null,\"rental_fee\":0,\"last_modified_by_id\":null,\"modification_reason\":null}', '{\"name\":\"adada - dafgaf\",\"city\":\"adada\",\"address\":\"dafgaf, adada, adada\",\"county\":\"adada\",\"sqm\":15,\"capacity\":15,\"ratecard\":0,\"pret_vanzare\":0,\"pret_flotant\":0,\"pret\":0,\"status\":\"disponibil\",\"observatii\":\"\",\"type\":\"da\",\"photo_link\":\"uploads\\/locations\\/location_68d4fd35c8472_1758788917.jpeg\",\"gps\":\"\",\"code\":\"\",\"size\":\"3x5\",\"illumination\":0,\"face\":\"A\",\"is_mobile\":0,\"decoration_cost\":0,\"material\":\"Blockout\",\"tip_suport\":\"da\",\"grup\":\"\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 08:28:42'),
(28, 14, 'DELETE_USER', 'users', 8, '{\"username\":\"muncioiu\",\"role\":\"vanzator\"}', NULL, '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 08:56:01'),
(29, 14, 'CREATE_USER', 'users', 15, NULL, '{\"username\":\"Denis Toma\",\"role\":\"vanzator\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 08:56:39'),
(30, 14, 'CREATE_USER', 'users', 16, NULL, '{\"username\":\"Mihai Serban\",\"role\":\"vanzator\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 08:57:06'),
(31, 14, 'DELETE_USER', 'users', 15, '{\"username\":\"Denis Toma\",\"role\":\"vanzator\"}', NULL, '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 09:00:29'),
(32, 14, 'DELETE_USER', 'users', 16, '{\"username\":\"Mihai Serban\",\"role\":\"vanzator\"}', NULL, '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 09:01:14'),
(33, 14, 'DELETE_USER', 'users', 6, '{\"username\":\"vanzator1\",\"role\":\"vanzator\"}', NULL, '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 09:01:19'),
(34, 14, 'CREATE_USER', 'users', 17, NULL, '{\"username\":\"Denis Toma\",\"role\":\"vanzator\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 09:01:49'),
(35, 14, 'CREATE_USER', 'users', 18, NULL, '{\"username\":\"Mihai Serban\",\"role\":\"vanzator\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 09:02:08'),
(36, 14, 'DELETE_USER', 'users', 5, '{\"username\":\"manager.vanzari\",\"role\":\"manager_vanzari\"}', NULL, '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 09:02:28'),
(37, 14, 'UPDATE_USER', 'users', 17, NULL, '{\"username\":\"Denis Toma\",\"role\":\"manager_agentie\",\"comune\":\"\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 09:03:48'),
(38, 14, 'UPDATE_USER', 'users', 18, NULL, '{\"username\":\"Mihai Serban\",\"role\":\"manager_agentie\",\"comune\":\"\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 09:03:55'),
(39, 14, 'delete', 'locations', 99, '{\"id\":99,\"city\":\"adada\",\"county\":\"adada\",\"address\":\"dafgaf, adada, adada\",\"type\":\"da\",\"gps\":\"\",\"code\":\"\",\"size\":\"3x5\",\"photo_link\":\"uploads\\/locations\\/location_68d4fd35c8472_1758788917.jpeg\",\"sqm\":15,\"illumination\":\"0\",\"ratecard\":0,\"pret_vanzare\":0,\"pret_flotant\":0,\"decoration_cost\":0,\"observatii\":\"\",\"status\":\"disponibil\",\"client\":null,\"client_id\":null,\"data_start\":null,\"data_end\":null,\"grup\":\"\",\"face\":\"A\",\"is_mobile\":0,\"parent_id\":null,\"rental_fee\":0,\"last_modified_by_id\":null,\"modification_reason\":null}', NULL, '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 09:05:03'),
(40, 14, 'UPDATE_USER', 'users', 18, NULL, '{\"username\":\"Mihai Serban\",\"role\":\"vanzator\",\"comune\":\"\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 09:05:45'),
(41, 1, 'create', 'locations', 100, NULL, '{\"name\":\"test\",\"city\":\"test\",\"address\":\"test\",\"county\":\"test \",\"sqm\":100,\"capacity\":0,\"ratecard\":10,\"pret_vanzare\":10,\"pret_flotant\":10,\"pret\":10,\"status\":\"disponibil\",\"observatii\":\"\",\"type\":\"\",\"photo_link\":\"\",\"gps\":\"44.323931,23.799140\",\"code\":\"\",\"size\":\"\",\"illumination\":0,\"face\":\"A\",\"is_mobile\":0,\"decoration_cost\":10,\"material\":\"Blockout\",\"tip_suport\":\"\",\"grup\":\"\"}', '86.126.179.1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 09:36:10'),
(42, 1, 'update', 'locations', 100, '{\"id\":100,\"city\":\"test\",\"county\":\"test \",\"address\":\"test\",\"type\":\"\",\"gps\":\"44.323931,23.799140\",\"code\":\"\",\"size\":\"\",\"photo_link\":\"\",\"sqm\":100,\"illumination\":\"0\",\"ratecard\":10,\"pret_vanzare\":10,\"pret_flotant\":10,\"decoration_cost\":10,\"observatii\":\"\",\"status\":\"disponibil\",\"client\":null,\"client_id\":null,\"data_start\":null,\"data_end\":null,\"grup\":\"\",\"face\":\"A\",\"is_mobile\":0,\"parent_id\":null,\"rental_fee\":0,\"last_modified_by_id\":null,\"modification_reason\":null}', '{\"name\":\"test - test\",\"city\":\"test\",\"address\":\"test, test, test \",\"county\":\"test \",\"sqm\":100,\"capacity\":100,\"ratecard\":10,\"pret_vanzare\":10,\"pret_flotant\":10,\"pret\":10,\"status\":\"disponibil\",\"observatii\":\"\",\"type\":\"\",\"photo_link\":\"\",\"gps\":\"44.323931,23.799140\",\"code\":\"\",\"size\":\"\",\"illumination\":0,\"face\":\"A\",\"is_mobile\":0,\"decoration_cost\":10,\"material\":\"Blockout\",\"tip_suport\":\"\",\"grup\":\"da\"}', '86.126.179.1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 09:36:41'),
(43, 14, 'update', 'locations', 100, '{\"id\":100,\"city\":\"test\",\"county\":\"test \",\"address\":\"test, test, test \",\"type\":\"\",\"gps\":\"44.323931,23.799140\",\"code\":\"\",\"size\":\"\",\"photo_link\":\"\",\"sqm\":100,\"illumination\":\"0\",\"ratecard\":10,\"pret_vanzare\":10,\"pret_flotant\":10,\"decoration_cost\":10,\"observatii\":\"\",\"status\":\"disponibil\",\"client\":null,\"client_id\":null,\"data_start\":null,\"data_end\":null,\"grup\":\"da\",\"face\":\"A\",\"is_mobile\":0,\"parent_id\":null,\"rental_fee\":0,\"last_modified_by_id\":null,\"modification_reason\":null}', '{\"name\":\"test - test, test, test \",\"city\":\"test\",\"address\":\"test, test, test , test, test \",\"county\":\"test \",\"sqm\":100,\"capacity\":100,\"ratecard\":10,\"pret_vanzare\":10,\"pret_flotant\":10,\"pret\":10,\"status\":\"inchiriat\",\"observatii\":\"\",\"type\":\"\",\"client\":3,\"photo_link\":\"\",\"gps\":\"44.323931,23.799140\",\"code\":\"\",\"size\":\"\",\"illumination\":0,\"face\":\"A\",\"is_mobile\":0,\"decoration_cost\":0,\"material\":\"Blockout\",\"tip_suport\":\"\",\"grup\":\"da\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 09:44:25'),
(44, 14, 'delete', 'locations', 100, '{\"id\":100,\"city\":\"test\",\"county\":\"test \",\"address\":\"test, test, test , test, test \",\"type\":\"\",\"gps\":\"44.323931,23.799140\",\"code\":\"\",\"size\":\"\",\"photo_link\":\"\",\"sqm\":100,\"illumination\":\"0\",\"ratecard\":10,\"pret_vanzare\":10,\"pret_flotant\":10,\"decoration_cost\":0,\"observatii\":\"\",\"status\":\"inchiriat\",\"client\":\"3\",\"client_id\":null,\"data_start\":null,\"data_end\":null,\"grup\":null,\"face\":\"A\",\"is_mobile\":0,\"parent_id\":null,\"rental_fee\":0,\"last_modified_by_id\":null,\"modification_reason\":null}', NULL, '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 09:45:31'),
(45, 17, 'create', 'locations', 101, NULL, '{\"name\":\"daa\",\"city\":\"dsd\",\"address\":\"ssggssg\",\"county\":\"fsfs\",\"sqm\":15,\"capacity\":0,\"ratecard\":0,\"pret_vanzare\":0,\"pret_flotant\":0,\"pret\":0,\"status\":\"disponibil\",\"observatii\":\"\",\"type\":\"\",\"photo_link\":\"\",\"gps\":\"\",\"code\":\"\",\"size\":\"\",\"illumination\":0,\"face\":\"A\",\"is_mobile\":0,\"decoration_cost\":0,\"material\":\"Blockout\",\"tip_suport\":\"\",\"grup\":\"\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 09:47:03'),
(46, 14, 'update', 'locations', 101, '{\"id\":101,\"city\":\"dsd\",\"county\":\"fsfs\",\"address\":\"ssggssg\",\"type\":\"\",\"gps\":\"\",\"code\":\"\",\"size\":\"\",\"photo_link\":\"\",\"sqm\":15,\"illumination\":\"0\",\"ratecard\":0,\"pret_vanzare\":0,\"pret_flotant\":0,\"decoration_cost\":0,\"observatii\":\"\",\"status\":\"disponibil\",\"client\":null,\"client_id\":null,\"data_start\":null,\"data_end\":null,\"grup\":\"\",\"face\":\"A\",\"is_mobile\":0,\"parent_id\":null,\"rental_fee\":0,\"last_modified_by_id\":null,\"modification_reason\":null}', '{\"name\":\"dsd - ssggssg\",\"city\":\"dsd\",\"address\":\"ssggssg, dsd, fsfs\",\"county\":\"fsfs\",\"sqm\":15,\"capacity\":15,\"ratecard\":0,\"pret_vanzare\":0,\"pret_flotant\":0,\"pret\":0,\"status\":\"inchiriat\",\"observatii\":\"\",\"type\":\"\",\"client\":3,\"photo_link\":\"\",\"gps\":\"\",\"code\":\"\",\"size\":\"\",\"illumination\":0,\"face\":\"A\",\"is_mobile\":0,\"decoration_cost\":0,\"material\":\"Blockout\",\"tip_suport\":\"\",\"grup\":\"\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 09:47:57'),
(47, 14, 'delete', 'locations', 101, '{\"id\":101,\"city\":\"dsd\",\"county\":\"fsfs\",\"address\":\"ssggssg, dsd, fsfs\",\"type\":\"\",\"gps\":\"\",\"code\":\"\",\"size\":\"\",\"photo_link\":\"\",\"sqm\":15,\"illumination\":\"0\",\"ratecard\":0,\"pret_vanzare\":0,\"pret_flotant\":0,\"decoration_cost\":0,\"observatii\":\"\",\"status\":\"inchiriat\",\"client\":\"3\",\"client_id\":null,\"data_start\":null,\"data_end\":null,\"grup\":\"\",\"face\":\"A\",\"is_mobile\":0,\"parent_id\":null,\"rental_fee\":0,\"last_modified_by_id\":null,\"modification_reason\":null}', NULL, '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 09:58:46'),
(48, 14, 'create', 'locations', 102, NULL, '{\"name\":\"Mesh Gara de Nord\",\"city\":\"Bucuresti\",\"address\":\"Incinta Gara de Nord\",\"county\":\"Sector 1 \",\"sqm\":90.150000000000005684341886080801486968994140625,\"capacity\":0,\"ratecard\":10000,\"pret_vanzare\":6300,\"pret_flotant\":0,\"pret\":10000,\"status\":\"disponibil\",\"observatii\":\"\",\"type\":\"Mesh\",\"photo_link\":\"\",\"gps\":\"44.44698426347371,26.074566071717197\",\"code\":\"B01MSH\",\"size\":\"21.83x4.13\",\"illumination\":0,\"face\":\"A\",\"is_mobile\":0,\"decoration_cost\":3840,\"material\":\"Frontlit\",\"tip_suport\":\"Mesh\",\"grup\":\"\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 10:05:20'),
(49, 14, 'update', 'locations', 102, '{\"id\":102,\"city\":\"Bucuresti\",\"county\":\"Sector 1 \",\"address\":\"Incinta Gara de Nord\",\"type\":\"Mesh\",\"gps\":\"44.44698426347371,26.074566071717197\",\"code\":\"B01MSH\",\"size\":\"21.83x4.13\",\"photo_link\":\"\",\"sqm\":90.150000000000005684341886080801486968994140625,\"illumination\":\"0\",\"ratecard\":10000,\"pret_vanzare\":6300,\"pret_flotant\":0,\"decoration_cost\":3840,\"observatii\":\"\",\"status\":\"disponibil\",\"client\":null,\"client_id\":null,\"data_start\":null,\"data_end\":null,\"grup\":\"\",\"face\":\"A\",\"is_mobile\":0,\"parent_id\":null,\"rental_fee\":0,\"last_modified_by_id\":null,\"modification_reason\":null}', '{\"name\":\"Bucuresti - Incinta Gara de Nord\",\"city\":\"Bucuresti\",\"address\":\"Incinta Gara de Nord, Bucuresti, Sector 1 \",\"county\":\"Sector 1 \",\"sqm\":90,\"capacity\":90,\"ratecard\":10000,\"pret_vanzare\":6300,\"pret_flotant\":0,\"pret\":10000,\"status\":\"disponibil\",\"observatii\":\"\",\"type\":\"Mesh\",\"photo_link\":\"\",\"gps\":\"44.44698426347371,26.074566071717197\",\"code\":\"B01MSH\",\"size\":\"21.83x4.13\",\"illumination\":0,\"face\":\"A\",\"is_mobile\":0,\"decoration_cost\":3840,\"material\":\"Blockout\",\"tip_suport\":\"Mesh\",\"grup\":\"Gara de Nord\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 10:05:59'),
(50, 14, 'update', 'locations', 102, '{\"id\":102,\"city\":\"Bucuresti\",\"county\":\"Sector 1 \",\"address\":\"Incinta Gara de Nord, Bucuresti, Sector 1 \",\"type\":\"Mesh\",\"gps\":\"44.44698426347371,26.074566071717197\",\"code\":\"B01MSH\",\"size\":\"21.83x4.13\",\"photo_link\":\"\",\"sqm\":90,\"illumination\":\"0\",\"ratecard\":10000,\"pret_vanzare\":6300,\"pret_flotant\":0,\"decoration_cost\":3840,\"observatii\":\"\",\"status\":\"disponibil\",\"client\":null,\"client_id\":null,\"data_start\":null,\"data_end\":null,\"grup\":\"Gara de Nord\",\"face\":\"A\",\"is_mobile\":0,\"parent_id\":null,\"rental_fee\":0,\"last_modified_by_id\":null,\"modification_reason\":null}', '{\"name\":\"Bucuresti - Incinta Gara de Nord, Bucuresti, Sector 1 \",\"city\":\"Bucuresti\",\"address\":\"Incinta Gara de Nord, Bucuresti, Sector 1 , Bucuresti, Sector 1 \",\"county\":\"Sector 1 \",\"sqm\":90,\"capacity\":90,\"ratecard\":10000,\"pret_vanzare\":6300,\"pret_flotant\":0,\"pret\":10000,\"status\":\"disponibil\",\"observatii\":\"\",\"type\":\"Mesh\",\"photo_link\":\"\",\"gps\":\"44.44698426347371,26.074566071717197\",\"code\":\"B01MSH\",\"size\":\"21.83x4.13\",\"illumination\":0,\"face\":\"A\",\"is_mobile\":0,\"decoration_cost\":3840,\"material\":\"Blockout\",\"tip_suport\":\"Mesh\",\"grup\":\"Gara de Nord\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 10:08:40'),
(51, 14, 'create', 'locations', 103, NULL, '{\"name\":\"Prisma Incinta Gara de Nord\",\"city\":\"Bucuresti\",\"address\":\"Incinta Gara de Nord 1\",\"county\":\"Sector 1\",\"sqm\":29.89999999999999857891452847979962825775146484375,\"capacity\":0,\"ratecard\":5000,\"pret_vanzare\":1750,\"pret_flotant\":0,\"pret\":5000,\"status\":\"disponibil\",\"observatii\":\"\",\"type\":\"Prisma\",\"photo_link\":\"\",\"gps\":\"44.446235800367226,26.074643841804857\",\"code\":\"PRSMG1\",\"size\":\"5X3\",\"illumination\":0,\"face\":\"A\",\"is_mobile\":0,\"decoration_cost\":1199.98000000000001818989403545856475830078125,\"material\":\"Blockout\",\"tip_suport\":\"Prisma\",\"grup\":\"Gara de Nord\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 10:15:57'),
(52, 14, 'update', 'locations', 102, '{\"id\":102,\"city\":\"Bucuresti\",\"county\":\"Sector 1 \",\"address\":\"Incinta Gara de Nord, Bucuresti, Sector 1 , Bucuresti, Sector 1 \",\"type\":\"Mesh\",\"gps\":\"44.44698426347371,26.074566071717197\",\"code\":\"B01MSH\",\"size\":\"21.83x4.13\",\"photo_link\":\"\",\"sqm\":90,\"illumination\":\"0\",\"ratecard\":10000,\"pret_vanzare\":6300,\"pret_flotant\":0,\"decoration_cost\":3840,\"observatii\":\"\",\"status\":\"disponibil\",\"client\":null,\"client_id\":null,\"data_start\":null,\"data_end\":null,\"grup\":\"Gara de Nord\",\"face\":\"A\",\"is_mobile\":0,\"parent_id\":null,\"rental_fee\":0,\"last_modified_by_id\":null,\"modification_reason\":null}', '{\"name\":\"Mesh\",\"city\":\"Bucuresti\",\"address\":\"Incinta Gara de Nord, Bucuresti, Sector 1 , Bucuresti, Sector 1 , Bucuresti, Sector 1 \",\"county\":\"Sector 1 \",\"sqm\":90,\"capacity\":90,\"ratecard\":10000,\"pret_vanzare\":6300,\"pret_flotant\":0,\"pret\":10000,\"status\":\"disponibil\",\"observatii\":\"\",\"type\":\"Mesh\",\"photo_link\":\"\",\"gps\":\"44.44698426347371,26.074566071717197\",\"code\":\"B01MSH\",\"size\":\"21.83x4.13\",\"illumination\":0,\"face\":\"A\",\"is_mobile\":0,\"decoration_cost\":3840,\"material\":\"Blockout\",\"tip_suport\":\"Mesh\",\"grup\":\"Gara de Nord\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 10:16:41'),
(53, 14, 'update', 'locations', 102, '{\"id\":102,\"city\":\"Bucuresti\",\"county\":\"Sector 1 \",\"address\":\"Incinta Gara de Nord, Bucuresti, Sector 1 , Bucuresti, Sector 1 , Bucuresti, Sector 1 \",\"type\":\"Mesh\",\"gps\":\"44.44698426347371,26.074566071717197\",\"code\":\"B01MSH\",\"size\":\"21.83x4.13\",\"photo_link\":\"\",\"sqm\":90,\"illumination\":\"0\",\"ratecard\":10000,\"pret_vanzare\":6300,\"pret_flotant\":0,\"decoration_cost\":3840,\"observatii\":\"\",\"status\":\"disponibil\",\"client\":null,\"client_id\":null,\"data_start\":null,\"data_end\":null,\"grup\":\"Gara de Nord\",\"face\":\"A\",\"is_mobile\":0,\"parent_id\":null,\"rental_fee\":0,\"last_modified_by_id\":null,\"modification_reason\":null}', '{\"name\":\"Bucuresti - Incinta Gara de Nord, Bucuresti, Sector 1 , Bucuresti, Sector 1 , Bucuresti, Sector 1 \",\"city\":\"Bucuresti\",\"address\":\"Incinta Gara de Nord, Bucuresti, Sector 1 , Bucuresti, Sector 1 , Bucuresti, Sector 1 , Bucuresti, Sector 1 \",\"county\":\"Sector 1 \",\"sqm\":90,\"capacity\":90,\"ratecard\":10000,\"pret_vanzare\":6300,\"pret_flotant\":0,\"pret\":10000,\"status\":\"disponibil\",\"observatii\":\"\",\"type\":\"Mesh\",\"photo_link\":\"\",\"gps\":\"44.44698426347371,26.074566071717197\",\"code\":\"B01MSH\",\"size\":\"21.83x4.13\",\"illumination\":0,\"face\":\"A\",\"is_mobile\":0,\"decoration_cost\":3840,\"material\":\"Blockout\",\"tip_suport\":\"Mesh\",\"grup\":\"Gara de Nord\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 10:16:57'),
(54, 14, 'update', 'locations', 102, '{\"id\":102,\"city\":\"Bucuresti\",\"county\":\"Sector 1 \",\"address\":\"Incinta Gara de Nord, Bucuresti, Sector 1 , Bucuresti, Sector 1 , Bucuresti, Sector 1 , Bucuresti, Sector 1 \",\"type\":\"Mesh\",\"gps\":\"44.44698426347371,26.074566071717197\",\"code\":\"B01MSH\",\"size\":\"21.83x4.13\",\"photo_link\":\"\",\"sqm\":90,\"illumination\":\"0\",\"ratecard\":10000,\"pret_vanzare\":6300,\"pret_flotant\":0,\"decoration_cost\":3840,\"observatii\":\"\",\"status\":\"disponibil\",\"client\":null,\"client_id\":null,\"data_start\":null,\"data_end\":null,\"grup\":\"Gara de Nord\",\"face\":\"A\",\"is_mobile\":0,\"parent_id\":null,\"rental_fee\":0,\"last_modified_by_id\":null,\"modification_reason\":null}', '{\"name\":\"Bucuresti - Incinta Gara de Nord, Bucuresti, Sector 1 , Bucuresti, Sector 1 , Bucuresti, Sector 1 , Bucuresti, Sector 1 \",\"city\":\"Bucuresti\",\"address\":\"Incinta Gara de Nord, Bucuresti, Sector 1 , Bucuresti, Sector 1 , Bucuresti, Sector 1 , Bucuresti, Sector 1 , Bucuresti, Sector 1 \",\"county\":\"Sector 1 \",\"sqm\":90,\"capacity\":90,\"ratecard\":10000,\"pret_vanzare\":6300,\"pret_flotant\":0,\"pret\":10000,\"status\":\"disponibil\",\"observatii\":\"\",\"type\":\"Mesh\",\"photo_link\":\"\",\"gps\":\"44.44698426347371,26.074566071717197\",\"code\":\"B01MSH\",\"size\":\"21.83x4.13\",\"illumination\":0,\"face\":\"A\",\"is_mobile\":0,\"decoration_cost\":3840,\"material\":\"Blockout\",\"tip_suport\":\"Mesh\",\"grup\":\"Gara de Nord\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 10:17:29'),
(55, 14, 'update', 'locations', 102, '{\"id\":102,\"city\":\"Bucuresti\",\"county\":\"Sector 1 \",\"address\":\"Incinta Gara de Nord, Bucuresti, Sector 1 , Bucuresti, Sector 1 , Bucuresti, Sector 1 , Bucuresti, Sector 1 , Bucuresti, Sector 1 \",\"type\":\"Mesh\",\"gps\":\"44.44698426347371,26.074566071717197\",\"code\":\"B01MSH\",\"size\":\"21.83x4.13\",\"photo_link\":\"\",\"sqm\":90,\"illumination\":\"0\",\"ratecard\":10000,\"pret_vanzare\":6300,\"pret_flotant\":0,\"decoration_cost\":3840,\"observatii\":\"\",\"status\":\"disponibil\",\"client\":null,\"client_id\":null,\"data_start\":null,\"data_end\":null,\"grup\":\"Gara de Nord\",\"face\":\"A\",\"is_mobile\":0,\"parent_id\":null,\"rental_fee\":0,\"last_modified_by_id\":null,\"modification_reason\":null}', '{\"name\":\"Bucuresti - Incinta Gara de Nord, Bucuresti, Sector 1 , Bucuresti, Sector 1 , Bucuresti, Sector 1 , Bucuresti, Sector 1 , Bucuresti, Sector 1 \",\"city\":\"Bucuresti\",\"address\":\"Incinta Gara de Nord, Bucuresti, Sector 1 , Bucuresti, Sector 1 , Bucuresti, Sector 1 , Bucuresti, Sector 1 , Bucuresti, Sector 1 , Bucuresti, Sector 1 \",\"county\":\"Sector 1 \",\"sqm\":90,\"capacity\":90,\"ratecard\":10000,\"pret_vanzare\":6300,\"pret_flotant\":0,\"pret\":10000,\"status\":\"disponibil\",\"observatii\":\"\",\"type\":\"Mesh\",\"photo_link\":\"\",\"gps\":\"44.44698426347371,26.074566071717197\",\"code\":\"B01MSH\",\"size\":\"21.83x4.13\",\"illumination\":0,\"face\":\"A\",\"is_mobile\":0,\"decoration_cost\":3840,\"material\":\"Blockout\",\"tip_suport\":\"Mesh\",\"grup\":\"Gara de Nord\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 10:17:32'),
(56, 14, 'update', 'locations', 103, '{\"id\":103,\"city\":\"Bucuresti\",\"county\":\"Sector 1\",\"address\":\"Incinta Gara de Nord 1\",\"type\":\"Prisma\",\"gps\":\"44.446235800367226,26.074643841804857\",\"code\":\"PRSMG1\",\"size\":\"5X3\",\"photo_link\":\"\",\"sqm\":29.89999999999999857891452847979962825775146484375,\"illumination\":\"0\",\"ratecard\":5000,\"pret_vanzare\":1750,\"pret_flotant\":0,\"decoration_cost\":1199.98000000000001818989403545856475830078125,\"observatii\":\"\",\"status\":\"disponibil\",\"client\":null,\"client_id\":null,\"data_start\":null,\"data_end\":null,\"grup\":\"Gara de Nord\",\"face\":\"A\",\"is_mobile\":0,\"parent_id\":null,\"rental_fee\":0,\"last_modified_by_id\":null,\"modification_reason\":null}', '{\"name\":\"Prisma Incinta Gara de Nord 1\",\"city\":\"Bucuresti\",\"address\":\"Incinta Gara de Nord 1, Bucuresti, Sector 1\",\"county\":\"Sector 1\",\"sqm\":29,\"capacity\":29,\"ratecard\":5000,\"pret_vanzare\":1750,\"pret_flotant\":0,\"pret\":5000,\"status\":\"disponibil\",\"observatii\":\"\",\"type\":\"Prisma\",\"photo_link\":\"\",\"gps\":\"44.446235800367226,26.074643841804857\",\"code\":\"PRSMG1\",\"size\":\"5X3\",\"illumination\":0,\"face\":\"A\",\"is_mobile\":0,\"decoration_cost\":1199.98000000000001818989403545856475830078125,\"material\":\"Blockout\",\"tip_suport\":\"Prisma\",\"grup\":\"Gara de Nord\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 10:17:58'),
(57, 14, 'update', 'locations', 102, '{\"id\":102,\"city\":\"Bucuresti\",\"county\":\"Sector 1 \",\"address\":\"Incinta Gara de Nord, Bucuresti, Sector 1 , Bucuresti, Sector 1 , Bucuresti, Sector 1 , Bucuresti, Sector 1 , Bucuresti, Sector 1 , Bucuresti, Sector 1 \",\"type\":\"Mesh\",\"gps\":\"44.44698426347371,26.074566071717197\",\"code\":\"B01MSH\",\"size\":\"21.83x4.13\",\"photo_link\":\"\",\"sqm\":90,\"illumination\":\"0\",\"ratecard\":10000,\"pret_vanzare\":6300,\"pret_flotant\":0,\"decoration_cost\":3840,\"observatii\":\"\",\"status\":\"disponibil\",\"client\":null,\"client_id\":null,\"data_start\":null,\"data_end\":null,\"grup\":\"Gara de Nord\",\"face\":\"A\",\"is_mobile\":0,\"parent_id\":null,\"rental_fee\":0,\"last_modified_by_id\":null,\"modification_reason\":null}', '{\"name\":\"Prisma Incinta Gara de Nord\",\"city\":\"Bucuresti\",\"address\":\"Incinta Gara de Nord\",\"county\":\"Sector 1 \",\"sqm\":90,\"capacity\":90,\"ratecard\":10000,\"pret_vanzare\":6300,\"pret_flotant\":0,\"pret\":10000,\"status\":\"disponibil\",\"observatii\":\"\",\"type\":\"Mesh\",\"photo_link\":\"\",\"gps\":\"44.44698426347371,26.074566071717197\",\"code\":\"B01MSH\",\"size\":\"21.83x4.13\",\"illumination\":0,\"face\":\"A\",\"is_mobile\":0,\"decoration_cost\":3840,\"material\":\"Blockout\",\"tip_suport\":\"Mesh\",\"grup\":\"Gara de Nord\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 10:19:08'),
(58, 14, 'update', 'locations', 102, '{\"id\":102,\"city\":\"Bucuresti\",\"county\":\"Sector 1 \",\"address\":\"Incinta Gara de Nord\",\"type\":\"Mesh\",\"gps\":\"44.44698426347371,26.074566071717197\",\"code\":\"B01MSH\",\"size\":\"21.83x4.13\",\"photo_link\":\"\",\"sqm\":90,\"illumination\":\"0\",\"ratecard\":10000,\"pret_vanzare\":6300,\"pret_flotant\":0,\"decoration_cost\":3840,\"observatii\":\"\",\"status\":\"disponibil\",\"client\":null,\"client_id\":null,\"data_start\":null,\"data_end\":null,\"grup\":\"Gara de Nord\",\"face\":\"A\",\"is_mobile\":0,\"parent_id\":null,\"rental_fee\":0,\"last_modified_by_id\":null,\"modification_reason\":null}', '{\"name\":\"Bucuresti - Incinta Gara de Nord\",\"city\":\"Bucuresti\",\"address\":\"Incinta Gara de Nord, Bucuresti, Sector 1 \",\"county\":\"Sector 1 \",\"sqm\":90,\"capacity\":90,\"ratecard\":10000,\"pret_vanzare\":6300,\"pret_flotant\":0,\"pret\":10000,\"status\":\"disponibil\",\"observatii\":\"\",\"type\":\"Mesh\",\"photo_link\":\"uploads\\/locations\\/location_68d517b00fb53_1758795696.jpeg\",\"gps\":\"44.44698426347371,26.074566071717197\",\"code\":\"B01MSH\",\"size\":\"21.83x4.13\",\"illumination\":0,\"face\":\"A\",\"is_mobile\":0,\"decoration_cost\":3840,\"material\":\"Blockout\",\"tip_suport\":\"Mesh\",\"grup\":\"Gara de Nord\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 10:21:38'),
(59, 14, 'update', 'locations', 102, '{\"id\":102,\"city\":\"Bucuresti\",\"county\":\"Sector 1 \",\"address\":\"Incinta Gara de Nord, Bucuresti, Sector 1 \",\"type\":\"Mesh\",\"gps\":\"44.44698426347371,26.074566071717197\",\"code\":\"B01MSH\",\"size\":\"21.83x4.13\",\"photo_link\":\"uploads\\/locations\\/location_68d517b00fb53_1758795696.jpeg\",\"sqm\":90,\"illumination\":\"0\",\"ratecard\":10000,\"pret_vanzare\":6300,\"pret_flotant\":0,\"decoration_cost\":3840,\"observatii\":\"\",\"status\":\"disponibil\",\"client\":null,\"client_id\":null,\"data_start\":null,\"data_end\":null,\"grup\":\"Gara de Nord\",\"face\":\"A\",\"is_mobile\":0,\"parent_id\":null,\"rental_fee\":0,\"last_modified_by_id\":null,\"modification_reason\":null}', '{\"name\":\"Bucuresti - Incinta Gara de Nord, Bucuresti, Sector 1 \",\"city\":\"Bucuresti\",\"address\":\"Incinta Gara de Nord, Bucuresti, Sector 1 , Bucuresti, Sector 1 \",\"county\":\"Sector 1 \",\"sqm\":90,\"capacity\":90,\"ratecard\":10000,\"pret_vanzare\":6300,\"pret_flotant\":0,\"pret\":10000,\"status\":\"inchiriat\",\"observatii\":\"\",\"type\":\"Mesh\",\"client\":3,\"photo_link\":\"uploads\\/locations\\/location_68d517b00fb53_1758795696.jpeg\",\"gps\":\"44.44698426347371,26.074566071717197\",\"code\":\"B01MSH\",\"size\":\"21.83x4.13\",\"illumination\":0,\"face\":\"A\",\"is_mobile\":0,\"decoration_cost\":0,\"material\":\"Blockout\",\"tip_suport\":\"Mesh\",\"grup\":\"Gara de Nord\"}', '82.76.35.125', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', '2025-09-25 10:35:25');

-- --------------------------------------------------------

--
-- Structură tabel pentru tabel `approvals`
--

CREATE TABLE `approvals` (
  `id` int(11) NOT NULL,
  `type` enum('discount','long_reservation','location_edit','client_transfer') NOT NULL,
  `entity_type` varchar(50) NOT NULL COMMENT 'Tipul entității (rezervari, clienti, etc)',
  `entity_id` int(11) NOT NULL COMMENT 'ID-ul entității',
  `requested_by_id` int(11) NOT NULL COMMENT 'Cine a solicitat aprobarea',
  `approved_by_id` int(11) DEFAULT NULL COMMENT 'Cine a aprobat',
  `status` enum('pending','approved','rejected') DEFAULT 'pending',
  `details` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'Detalii despre solicitare' CHECK (json_valid(`details`)),
  `reason` text DEFAULT NULL COMMENT 'Motivul aprobării/respingerii',
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Structură tabel pentru tabel `clienti`
--

CREATE TABLE `clienti` (
  `id` int(11) NOT NULL,
  `nume` varchar(255) NOT NULL,
  `nume_client` varchar(255) DEFAULT NULL,
  `nume_firma` varchar(255) DEFAULT NULL,
  `cui` varchar(64) DEFAULT NULL,
  `adresa` text DEFAULT NULL,
  `contact` text DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `phone` varchar(255) DEFAULT NULL,
  `observatii` text DEFAULT NULL,
  `tip` varchar(32) DEFAULT 'client_direct',
  `tip_client` enum('agentie_media','client_direct') DEFAULT 'client_direct',
  `contract_id` int(11) DEFAULT NULL,
  `payment_terms` int(11) DEFAULT 30 COMMENT 'Payment terms in days',
  `billing_type` enum('end_of_month','beginning_of_month','on_montage','one_time') DEFAULT 'end_of_month' COMMENT 'When to bill the client',
  `penalty_rate` decimal(5,2) DEFAULT 0.10 COMMENT 'Daily penalty rate percentage',
  `vat_payer` tinyint(1) DEFAULT 1 COMMENT 'Whether client is VAT payer',
  `assigned_seller_id` int(11) DEFAULT NULL COMMENT 'ID vânzător responsabil'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Eliminarea datelor din tabel `clienti`
--

INSERT INTO `clienti` (`id`, `nume`, `nume_client`, `nume_firma`, `cui`, `adresa`, `contact`, `email`, `phone`, `observatii`, `tip`, `tip_client`, `contract_id`, `payment_terms`, `billing_type`, `penalty_rate`, `vat_payer`, `assigned_seller_id`) VALUES
(3, '2112', '2112', 'dsadas', '2113123', 'dasdasd', NULL, 'sdadsad', '122112', 'dasdasda', 'client_direct', 'client_direct', NULL, 30, 'end_of_month', 0.10, 1, NULL);

-- --------------------------------------------------------

--
-- Structură tabel pentru tabel `client_contacts`
--

CREATE TABLE `client_contacts` (
  `id` int(11) NOT NULL,
  `client_id` int(11) NOT NULL,
  `nume` varchar(255) DEFAULT NULL,
  `rol` varchar(255) DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `phone` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Eliminarea datelor din tabel `client_contacts`
--

INSERT INTO `client_contacts` (`id`, `client_id`, `nume`, `rol`, `email`, `phone`) VALUES
(1, 3, 'Pasere', 'dadada', 'pasdaksdw', '076382312');

-- --------------------------------------------------------

--
-- Structură tabel pentru tabel `client_contracts`
--

CREATE TABLE `client_contracts` (
  `id` int(11) NOT NULL,
  `client_id` int(11) NOT NULL,
  `contract_number` varchar(100) NOT NULL,
  `contract_date` date NOT NULL,
  `payment_terms` int(11) NOT NULL DEFAULT 30,
  `billing_day` int(11) NOT NULL DEFAULT 28,
  `billing_type` enum('end_of_month','beginning_of_month') DEFAULT 'end_of_month',
  `vat_payer` tinyint(1) DEFAULT 1,
  `status` enum('active','inactive','expired') DEFAULT 'active',
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Structură tabel pentru tabel `client_documents`
--

CREATE TABLE `client_documents` (
  `id` int(11) NOT NULL,
  `client_id` int(11) NOT NULL,
  `document_name` varchar(255) NOT NULL,
  `file_path` varchar(500) NOT NULL,
  `file_size` bigint(20) NOT NULL,
  `mime_type` varchar(100) DEFAULT 'application/pdf',
  `document_type` enum('contract','annex','other') DEFAULT 'contract',
  `upload_date` timestamp NULL DEFAULT current_timestamp(),
  `uploaded_by` int(11) DEFAULT NULL,
  `description` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Eliminarea datelor din tabel `client_documents`
--

INSERT INTO `client_documents` (`id`, `client_id`, `document_name`, `file_path`, `file_size`, `mime_type`, `document_type`, `upload_date`, `uploaded_by`, `description`) VALUES
(1, 3, 'dummy.pdf', 'uploads/documents/doc_68c80fa2474cb_1757941666.pdf', 13264, 'application/pdf', 'contract', '2025-09-15 13:07:46', 2, NULL);

-- --------------------------------------------------------

--
-- Structură tabel pentru tabel `decorari`
--

CREATE TABLE `decorari` (
  `id` int(11) NOT NULL,
  `loc_id` int(11) NOT NULL,
  `rez_id` int(11) DEFAULT NULL,
  `data` date NOT NULL,
  `decor_cost` double DEFAULT NULL,
  `prod_cost` double DEFAULT NULL,
  `created_by` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Structură tabel pentru tabel `decorations_tasks`
--

CREATE TABLE `decorations_tasks` (
  `id` int(11) NOT NULL,
  `location_id` int(11) NOT NULL,
  `reservation_id` int(11) DEFAULT NULL,
  `assigned_to` int(11) NOT NULL,
  `created_by` int(11) NOT NULL,
  `task_type` enum('installation','removal','maintenance','monitoring') NOT NULL DEFAULT 'installation',
  `title` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `priority` enum('low','medium','high','urgent') NOT NULL DEFAULT 'medium',
  `status` enum('pending','assigned','in_progress','completed','cancelled') NOT NULL DEFAULT 'pending',
  `scheduled_date` date DEFAULT NULL,
  `start_time` time DEFAULT NULL,
  `end_time` time DEFAULT NULL,
  `estimated_duration` int(11) DEFAULT NULL COMMENT 'minutes',
  `actual_duration` int(11) DEFAULT NULL COMMENT 'minutes',
  `production_cost` decimal(10,2) DEFAULT 0.00,
  `materials_needed` text DEFAULT NULL,
  `special_requirements` text DEFAULT NULL,
  `weather_conditions` varchar(100) DEFAULT NULL,
  `access_instructions` text DEFAULT NULL,
  `safety_notes` text DEFAULT NULL,
  `completion_notes` text DEFAULT NULL,
  `client_feedback` text DEFAULT NULL,
  `internal_notes` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `completed_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Eliminarea datelor din tabel `decorations_tasks`
--

INSERT INTO `decorations_tasks` (`id`, `location_id`, `reservation_id`, `assigned_to`, `created_by`, `task_type`, `title`, `description`, `priority`, `status`, `scheduled_date`, `start_time`, `end_time`, `estimated_duration`, `actual_duration`, `production_cost`, `materials_needed`, `special_requirements`, `weather_conditions`, `access_instructions`, `safety_notes`, `completion_notes`, `client_feedback`, `internal_notes`, `created_at`, `updated_at`, `completed_at`) VALUES
(1, 1, NULL, 7, 1, 'installation', 'Instalare bannere publicitare', 'Instalare 3 bannere de 2x3m pe clădirea din centrul orașului. Necesită echipament de siguranță pentru lucru la înălțime.', 'high', 'pending', '2025-09-01', NULL, NULL, NULL, NULL, 150.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2025-08-30 11:28:03', '2025-08-30 11:28:03', NULL);

-- --------------------------------------------------------

--
-- Structură tabel pentru tabel `decoration_photos`
--

CREATE TABLE `decoration_photos` (
  `id` int(11) NOT NULL,
  `task_id` int(11) NOT NULL,
  `photo_type` enum('before','during','after','monitoring','issue','completion') NOT NULL,
  `file_name` varchar(255) NOT NULL,
  `file_path` varchar(500) NOT NULL,
  `file_size` int(11) DEFAULT NULL,
  `mime_type` varchar(100) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `uploaded_by` int(11) NOT NULL,
  `upload_timestamp` timestamp NULL DEFAULT current_timestamp(),
  `is_primary` tinyint(1) DEFAULT 0,
  `gps_latitude` decimal(10,8) DEFAULT NULL,
  `gps_longitude` decimal(11,8) DEFAULT NULL,
  `metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`metadata`))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Structură tabel pentru tabel `decoration_types`
--

CREATE TABLE `decoration_types` (
  `id` int(11) NOT NULL,
  `nume` varchar(255) NOT NULL,
  `descriere` text DEFAULT NULL,
  `pret` decimal(10,2) DEFAULT NULL,
  `status` enum('active','inactive') DEFAULT 'active',
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Structură tabel pentru tabel `firme`
--

CREATE TABLE `firme` (
  `id` int(11) NOT NULL,
  `nume` varchar(255) NOT NULL,
  `cui` varchar(64) DEFAULT NULL,
  `adresa` varchar(500) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Eliminarea datelor din tabel `firme`
--

INSERT INTO `firme` (`id`, `nume`, `cui`, `adresa`) VALUES
(3, 'test', '242252525', 'aaaa');

-- --------------------------------------------------------

--
-- Structură tabel pentru tabel `invoices`
--

CREATE TABLE `invoices` (
  `id` int(11) NOT NULL,
  `invoice_number` varchar(50) NOT NULL,
  `client_id` int(11) NOT NULL,
  `reservation_id` int(11) DEFAULT NULL,
  `amount` decimal(10,2) NOT NULL,
  `issue_date` date NOT NULL,
  `due_date` date NOT NULL,
  `status` enum('pending','paid','overdue','cancelled') DEFAULT 'pending',
  `type` enum('rental','received','penalty') DEFAULT 'rental',
  `description` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Eliminarea datelor din tabel `invoices`
--

INSERT INTO `invoices` (`id`, `invoice_number`, `client_id`, `reservation_id`, `amount`, `issue_date`, `due_date`, `status`, `type`, `description`, `created_at`, `updated_at`) VALUES
(7, 'INV-2025-7195', 3, NULL, 2000.00, '2025-09-02', '2025-09-02', 'paid', 'rental', '', '2025-09-25 08:30:06', '2025-09-25 09:11:42');

-- --------------------------------------------------------

--
-- Structură tabel pentru tabel `locatii`
--

CREATE TABLE `locatii` (
  `id` int(11) NOT NULL,
  `city` varchar(255) DEFAULT NULL,
  `county` varchar(255) DEFAULT NULL,
  `address` varchar(500) DEFAULT NULL,
  `type` varchar(255) DEFAULT NULL,
  `gps` varchar(500) DEFAULT NULL,
  `code` varchar(255) DEFAULT NULL,
  `size` varchar(255) DEFAULT NULL,
  `photo_link` varchar(500) DEFAULT NULL,
  `sqm` double DEFAULT NULL,
  `illumination` varchar(500) DEFAULT NULL,
  `ratecard` double DEFAULT NULL,
  `pret_vanzare` double DEFAULT NULL,
  `pret_flotant` double DEFAULT NULL,
  `decoration_cost` double DEFAULT NULL,
  `observatii` text DEFAULT NULL,
  `status` varchar(32) DEFAULT 'Disponibil',
  `client` varchar(500) DEFAULT NULL,
  `client_id` int(11) DEFAULT NULL,
  `data_start` date DEFAULT NULL,
  `data_end` date DEFAULT NULL,
  `grup` varchar(255) DEFAULT NULL,
  `face` varchar(32) DEFAULT 'Fața A',
  `is_mobile` tinyint(1) DEFAULT 0,
  `parent_id` int(11) DEFAULT NULL,
  `rental_fee` double DEFAULT 0,
  `last_modified_by_id` int(11) DEFAULT NULL COMMENT 'Ultimul utilizator care a modificat',
  `modification_reason` text DEFAULT NULL COMMENT 'Motivul modificării'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Eliminarea datelor din tabel `locatii`
--

INSERT INTO `locatii` (`id`, `city`, `county`, `address`, `type`, `gps`, `code`, `size`, `photo_link`, `sqm`, `illumination`, `ratecard`, `pret_vanzare`, `pret_flotant`, `decoration_cost`, `observatii`, `status`, `client`, `client_id`, `data_start`, `data_end`, `grup`, `face`, `is_mobile`, `parent_id`, `rental_fee`, `last_modified_by_id`, `modification_reason`) VALUES
(102, 'Bucuresti', 'Sector 1 ', 'Incinta Gara de Nord, Bucuresti, Sector 1 , Bucuresti, Sector 1 ', 'Mesh', '44.44698426347371,26.074566071717197', 'B01MSH', '21.83x4.13', 'uploads/locations/location_68d517b00fb53_1758795696.jpeg', 90, '0', 10000, 6300, 0, 0, '', 'inchiriat', '3', NULL, NULL, NULL, 'Gara de Nord', 'A', 0, NULL, 0, NULL, NULL),
(103, 'Bucuresti', 'Sector 1', 'Incinta Gara de Nord 1, Bucuresti, Sector 1', 'Prisma', '44.446235800367226,26.074643841804857', 'PRSMG1', '5X3', '', 29, '0', 5000, 1750, 0, 1199.98, '', 'disponibil', NULL, NULL, NULL, NULL, 'Gara de Nord', 'A', 0, NULL, 0, NULL, NULL);

-- --------------------------------------------------------

--
-- Structură tabel pentru tabel `location_groups`
--

CREATE TABLE `location_groups` (
  `id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `color` varchar(7) DEFAULT '#667eea',
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Eliminarea datelor din tabel `location_groups`
--

INSERT INTO `location_groups` (`id`, `name`, `description`, `color`, `created_at`, `updated_at`) VALUES
(5, 'DN1', '', '#667eea', '2025-09-25 09:44:48', '2025-09-25 09:44:48'),
(6, 'CENTURA BUCURESTI', '', '#667eea', '2025-09-25 09:44:56', '2025-09-25 09:44:56'),
(7, 'Gara de Nord', '', '#667eea', '2025-09-25 10:05:36', '2025-09-25 10:05:36');

-- --------------------------------------------------------

--
-- Structură tabel pentru tabel `location_monitoring`
--

CREATE TABLE `location_monitoring` (
  `id` int(11) NOT NULL,
  `location_id` int(11) NOT NULL,
  `monitored_by` int(11) NOT NULL,
  `monitoring_date` date NOT NULL,
  `monitoring_time` time DEFAULT NULL,
  `condition_rating` enum('excellent','good','fair','poor','critical') NOT NULL,
  `issues_found` text DEFAULT NULL,
  `maintenance_needed` tinyint(1) DEFAULT 0,
  `photos_count` int(11) DEFAULT 0,
  `weather_conditions` varchar(100) DEFAULT NULL,
  `access_notes` text DEFAULT NULL,
  `recommendations` text DEFAULT NULL,
  `next_monitoring_date` date DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Structură tabel pentru tabel `received_invoices`
--

CREATE TABLE `received_invoices` (
  `id` int(11) NOT NULL,
  `invoice_name` varchar(255) NOT NULL,
  `vendor_name` varchar(255) NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `penalty_amount` decimal(10,2) DEFAULT 0.00,
  `total_with_penalties` decimal(10,2) DEFAULT 0.00,
  `issue_date` date NOT NULL,
  `due_date` date NOT NULL,
  `status` enum('pending','paid','overdue') DEFAULT 'pending',
  `category` varchar(100) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `location_id` int(11) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Structură tabel pentru tabel `rezervari`
--

CREATE TABLE `rezervari` (
  `id` int(11) NOT NULL,
  `loc_id` int(11) NOT NULL,
  `client` varchar(500) NOT NULL,
  `client_id` int(11) DEFAULT NULL,
  `firma_id` int(11) DEFAULT NULL,
  `data_start` date NOT NULL,
  `data_end` date NOT NULL,
  `suma` double DEFAULT NULL,
  `created_by` varchar(255) DEFAULT NULL,
  `created_on` timestamp NULL DEFAULT current_timestamp(),
  `campaign` varchar(500) DEFAULT NULL,
  `decor_cost` double DEFAULT NULL,
  `prod_cost` double DEFAULT NULL,
  `billing_date` date DEFAULT NULL COMMENT 'When this reservation should be billed',
  `invoice_id` int(11) DEFAULT NULL COMMENT 'Associated invoice ID',
  `billing_notes` text DEFAULT NULL COMMENT 'Special billing instructions',
  `created_by_id` int(11) DEFAULT NULL COMMENT 'ID utilizator care a creat rezervarea',
  `requires_approval` tinyint(1) DEFAULT 0 COMMENT 'Rezervarea necesită aprobare',
  `approved_by_id` int(11) DEFAULT NULL COMMENT 'ID utilizator care a aprobat',
  `approval_status` enum('pending','approved','rejected') DEFAULT 'approved' COMMENT 'Status aprobare'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Structură tabel pentru tabel `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `username` varchar(255) NOT NULL,
  `password` text NOT NULL,
  `role` enum('admin','ceo','manager_agentie','manager_vanzari','vanzator','alpinist') NOT NULL,
  `comune` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `skills` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'Alpinist skills: heights, tools, certifications' CHECK (json_valid(`skills`)),
  `availability_schedule` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'Weekly availability schedule' CHECK (json_valid(`availability_schedule`)),
  `emergency_contact` varchar(255) DEFAULT NULL,
  `certification_expiry` date DEFAULT NULL,
  `equipment_list` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Eliminarea datelor din tabel `users`
--

INSERT INTO `users` (`id`, `username`, `password`, `role`, `comune`, `created_at`, `skills`, `availability_schedule`, `emergency_contact`, `certification_expiry`, `equipment_list`) VALUES
(1, 'admin', 'aa5138cd081c6c85b734b1c0ae252f59$e166ef458cc429d51885c175cbc43843c185d1fd04b828be3e09ed8df63d174f', 'admin', NULL, '2025-08-29 21:29:21', NULL, NULL, NULL, NULL, NULL),
(2, 'admin1', '6b400d900d43327d5e093b13c1fe61c8ed390c05224b88339e24dd7e1006e080$a6e59c01a95e9b92e91564161e91bb7f56352137dc5fb962aec3a9fe01af1edc', 'admin', NULL, '2025-08-29 21:29:21', NULL, NULL, NULL, NULL, NULL),
(3, 'ceo', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'ceo', NULL, '2025-08-29 21:29:21', NULL, NULL, NULL, NULL, NULL),
(4, 'manager.agentie', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'manager_agentie', NULL, '2025-08-29 21:29:21', NULL, NULL, NULL, NULL, NULL),
(7, 'alpinist1', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'alpinist', NULL, '2025-08-29 21:29:21', NULL, NULL, NULL, NULL, NULL),
(9, 'alpinist2', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'alpinist', NULL, '2025-08-30 11:09:41', '{\"tools\": [\"crane\", \"specialized_equipment\"], \"heights\": [\"0-100m\", \"100m+\"], \"certifications\": [\"advanced_climbing\"]}', NULL, 'Contact urgență: +40723456789', NULL, NULL),
(14, 'Nicola Edward', '$2y$10$RpyfZ074wBR5zMzC4O6SRuuBokZ1MO3Cov.am5rpEIlbRyAKlvyUe', 'admin', '', '2025-09-22 12:30:01', NULL, NULL, NULL, NULL, NULL),
(17, 'Denis Toma', '$2y$10$Lrsykc2MMtw1bHgjDcxlr.5PBDmFC6IKhvVlmu57wClwO1cppRuOG', 'manager_agentie', '', '2025-09-25 09:01:49', NULL, NULL, NULL, NULL, NULL),
(18, 'Mihai Serban', '$2y$10$sz2/3392lPxmhMlLp6Cp1Oi3j/68HjVQ/7cxok5tKl0MDySdohYom', 'vanzator', '', '2025-09-25 09:02:08', NULL, NULL, NULL, NULL, NULL);

--
-- Indexuri pentru tabele eliminate
--

--
-- Indexuri pentru tabele `activity_logs`
--
ALTER TABLE `activity_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_user` (`user_id`),
  ADD KEY `idx_action` (`action`),
  ADD KEY `idx_entity` (`entity_type`,`entity_id`),
  ADD KEY `idx_created` (`created_at`);

--
-- Indexuri pentru tabele `approvals`
--
ALTER TABLE `approvals`
  ADD PRIMARY KEY (`id`),
  ADD KEY `approved_by_id` (`approved_by_id`),
  ADD KEY `idx_status` (`status`),
  ADD KEY `idx_type` (`type`),
  ADD KEY `idx_requested_by` (`requested_by_id`),
  ADD KEY `idx_approvals_type` (`type`),
  ADD KEY `idx_approvals_status` (`status`),
  ADD KEY `idx_approvals_requested_by` (`requested_by_id`),
  ADD KEY `idx_approvals_entity_type` (`entity_type`),
  ADD KEY `idx_approvals_status_type` (`status`,`type`);

--
-- Indexuri pentru tabele `clienti`
--
ALTER TABLE `clienti`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `nume` (`nume`),
  ADD KEY `idx_cui` (`cui`),
  ADD KEY `idx_email` (`email`),
  ADD KEY `assigned_seller_id` (`assigned_seller_id`),
  ADD KEY `idx_clienti_nume` (`nume_client`),
  ADD KEY `idx_clienti_firma` (`nume_firma`),
  ADD KEY `idx_clienti_payment_terms` (`payment_terms`);

--
-- Indexuri pentru tabele `client_contacts`
--
ALTER TABLE `client_contacts`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_client_id` (`client_id`);

--
-- Indexuri pentru tabele `client_contracts`
--
ALTER TABLE `client_contracts`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `contract_number` (`contract_number`),
  ADD KEY `idx_client_id` (`client_id`),
  ADD KEY `idx_contract_number` (`contract_number`);

--
-- Indexuri pentru tabele `client_documents`
--
ALTER TABLE `client_documents`
  ADD PRIMARY KEY (`id`),
  ADD KEY `uploaded_by` (`uploaded_by`),
  ADD KEY `idx_client_id` (`client_id`),
  ADD KEY `idx_document_type` (`document_type`),
  ADD KEY `idx_upload_date` (`upload_date`);

--
-- Indexuri pentru tabele `decorari`
--
ALTER TABLE `decorari`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_loc_id` (`loc_id`),
  ADD KEY `idx_rez_id` (`rez_id`);

--
-- Indexuri pentru tabele `decorations_tasks`
--
ALTER TABLE `decorations_tasks`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_decorations_tasks_assigned` (`assigned_to`),
  ADD KEY `idx_decorations_tasks_status` (`status`),
  ADD KEY `idx_decorations_tasks_scheduled` (`scheduled_date`),
  ADD KEY `idx_decorations_tasks_priority` (`priority`),
  ADD KEY `idx_decorations_tasks_assigned_status` (`assigned_to`,`status`),
  ADD KEY `idx_decorations_tasks_status_scheduled` (`status`,`scheduled_date`),
  ADD KEY `idx_decorations_tasks_location` (`location_id`),
  ADD KEY `idx_decorations_tasks_created_by` (`created_by`),
  ADD KEY `idx_decorations_tasks_completed` (`completed_at`);

--
-- Indexuri pentru tabele `decoration_photos`
--
ALTER TABLE `decoration_photos`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_decoration_photos_task` (`task_id`),
  ADD KEY `idx_decoration_photos_uploaded_by` (`uploaded_by`),
  ADD KEY `idx_decoration_photos_type` (`photo_type`),
  ADD KEY `idx_decoration_photos_timestamp` (`upload_timestamp`),
  ADD KEY `idx_decoration_photos_task_type` (`task_id`,`photo_type`);

--
-- Indexuri pentru tabele `decoration_types`
--
ALTER TABLE `decoration_types`
  ADD PRIMARY KEY (`id`);

--
-- Indexuri pentru tabele `firme`
--
ALTER TABLE `firme`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `nume` (`nume`),
  ADD KEY `idx_cui` (`cui`);

--
-- Indexuri pentru tabele `invoices`
--
ALTER TABLE `invoices`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `invoice_number` (`invoice_number`),
  ADD KEY `idx_client_id` (`client_id`),
  ADD KEY `idx_due_date` (`due_date`),
  ADD KEY `idx_status` (`status`),
  ADD KEY `idx_invoices_client` (`client_id`),
  ADD KEY `idx_invoices_due_date` (`due_date`),
  ADD KEY `idx_invoices_status` (`status`),
  ADD KEY `idx_invoices_issue_date` (`issue_date`),
  ADD KEY `idx_invoices_status_due` (`status`,`due_date`),
  ADD KEY `idx_invoices_reservation` (`reservation_id`);

--
-- Indexuri pentru tabele `locatii`
--
ALTER TABLE `locatii`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_grup` (`grup`),
  ADD KEY `idx_status` (`status`),
  ADD KEY `last_modified_by_id` (`last_modified_by_id`),
  ADD KEY `idx_locatii_status` (`status`),
  ADD KEY `idx_locatii_city` (`city`),
  ADD KEY `idx_locatii_county` (`county`),
  ADD KEY `idx_locatii_client` (`client_id`),
  ADD KEY `idx_locatii_city_status` (`city`,`status`),
  ADD KEY `idx_locatii_type` (`type`);

--
-- Indexuri pentru tabele `location_groups`
--
ALTER TABLE `location_groups`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `name` (`name`);

--
-- Indexuri pentru tabele `location_monitoring`
--
ALTER TABLE `location_monitoring`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_location_monitoring` (`location_id`,`monitoring_date`),
  ADD KEY `idx_monitored_by` (`monitored_by`),
  ADD KEY `idx_monitoring_date` (`monitoring_date`);

--
-- Indexuri pentru tabele `received_invoices`
--
ALTER TABLE `received_invoices`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_due_date` (`due_date`),
  ADD KEY `idx_status` (`status`),
  ADD KEY `idx_vendor` (`vendor_name`),
  ADD KEY `idx_received_invoices_due` (`due_date`),
  ADD KEY `idx_received_invoices_status` (`status`),
  ADD KEY `idx_received_invoices_location` (`location_id`),
  ADD KEY `idx_received_invoices_status_due` (`status`,`due_date`);

--
-- Indexuri pentru tabele `rezervari`
--
ALTER TABLE `rezervari`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_loc_id` (`loc_id`),
  ADD KEY `idx_client_id` (`client_id`),
  ADD KEY `idx_firma_id` (`firma_id`),
  ADD KEY `idx_data_start` (`data_start`),
  ADD KEY `idx_data_end` (`data_end`),
  ADD KEY `invoice_id` (`invoice_id`),
  ADD KEY `created_by_id` (`created_by_id`),
  ADD KEY `approved_by_id` (`approved_by_id`),
  ADD KEY `idx_rezervari_client` (`client_id`),
  ADD KEY `idx_rezervari_location` (`loc_id`),
  ADD KEY `idx_rezervari_start_date` (`data_start`),
  ADD KEY `idx_rezervari_end_date` (`data_end`),
  ADD KEY `idx_rezervari_approval` (`approval_status`),
  ADD KEY `idx_rezervari_date_range` (`data_start`,`data_end`),
  ADD KEY `idx_rezervari_client_approval` (`client_id`,`approval_status`);

--
-- Indexuri pentru tabele `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `username` (`username`),
  ADD KEY `idx_username` (`username`),
  ADD KEY `idx_users_role` (`role`),
  ADD KEY `idx_users_username` (`username`);

--
-- AUTO_INCREMENT pentru tabele eliminate
--

--
-- AUTO_INCREMENT pentru tabele `activity_logs`
--
ALTER TABLE `activity_logs`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=60;

--
-- AUTO_INCREMENT pentru tabele `approvals`
--
ALTER TABLE `approvals`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT pentru tabele `clienti`
--
ALTER TABLE `clienti`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT pentru tabele `client_contacts`
--
ALTER TABLE `client_contacts`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT pentru tabele `client_contracts`
--
ALTER TABLE `client_contracts`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT pentru tabele `client_documents`
--
ALTER TABLE `client_documents`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT pentru tabele `decorari`
--
ALTER TABLE `decorari`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT pentru tabele `decorations_tasks`
--
ALTER TABLE `decorations_tasks`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT pentru tabele `decoration_photos`
--
ALTER TABLE `decoration_photos`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT pentru tabele `decoration_types`
--
ALTER TABLE `decoration_types`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT pentru tabele `firme`
--
ALTER TABLE `firme`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT pentru tabele `invoices`
--
ALTER TABLE `invoices`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT pentru tabele `locatii`
--
ALTER TABLE `locatii`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=104;

--
-- AUTO_INCREMENT pentru tabele `location_groups`
--
ALTER TABLE `location_groups`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT pentru tabele `location_monitoring`
--
ALTER TABLE `location_monitoring`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT pentru tabele `received_invoices`
--
ALTER TABLE `received_invoices`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT pentru tabele `rezervari`
--
ALTER TABLE `rezervari`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=80;

--
-- AUTO_INCREMENT pentru tabele `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=19;

--
-- Constrângeri pentru tabele eliminate
--

--
-- Constrângeri pentru tabele `activity_logs`
--
ALTER TABLE `activity_logs`
  ADD CONSTRAINT `activity_logs_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constrângeri pentru tabele `approvals`
--
ALTER TABLE `approvals`
  ADD CONSTRAINT `approvals_ibfk_1` FOREIGN KEY (`requested_by_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `approvals_ibfk_2` FOREIGN KEY (`approved_by_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constrângeri pentru tabele `clienti`
--
ALTER TABLE `clienti`
  ADD CONSTRAINT `clienti_ibfk_1` FOREIGN KEY (`assigned_seller_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constrângeri pentru tabele `client_contacts`
--
ALTER TABLE `client_contacts`
  ADD CONSTRAINT `client_contacts_ibfk_1` FOREIGN KEY (`client_id`) REFERENCES `clienti` (`id`) ON DELETE CASCADE;

--
-- Constrângeri pentru tabele `client_contracts`
--
ALTER TABLE `client_contracts`
  ADD CONSTRAINT `client_contracts_ibfk_1` FOREIGN KEY (`client_id`) REFERENCES `clienti` (`id`) ON DELETE CASCADE;

--
-- Constrângeri pentru tabele `client_documents`
--
ALTER TABLE `client_documents`
  ADD CONSTRAINT `client_documents_ibfk_1` FOREIGN KEY (`client_id`) REFERENCES `clienti` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `client_documents_ibfk_2` FOREIGN KEY (`uploaded_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constrângeri pentru tabele `decorari`
--
ALTER TABLE `decorari`
  ADD CONSTRAINT `decorari_ibfk_1` FOREIGN KEY (`loc_id`) REFERENCES `locatii` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `decorari_ibfk_2` FOREIGN KEY (`rez_id`) REFERENCES `rezervari` (`id`) ON DELETE SET NULL;

--
-- Constrângeri pentru tabele `invoices`
--
ALTER TABLE `invoices`
  ADD CONSTRAINT `invoices_ibfk_1` FOREIGN KEY (`client_id`) REFERENCES `clienti` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `invoices_ibfk_2` FOREIGN KEY (`reservation_id`) REFERENCES `rezervari` (`id`) ON DELETE SET NULL;

--
-- Constrângeri pentru tabele `locatii`
--
ALTER TABLE `locatii`
  ADD CONSTRAINT `locatii_ibfk_1` FOREIGN KEY (`last_modified_by_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constrângeri pentru tabele `location_monitoring`
--
ALTER TABLE `location_monitoring`
  ADD CONSTRAINT `location_monitoring_ibfk_1` FOREIGN KEY (`location_id`) REFERENCES `locatii` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `location_monitoring_ibfk_2` FOREIGN KEY (`monitored_by`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constrângeri pentru tabele `received_invoices`
--
ALTER TABLE `received_invoices`
  ADD CONSTRAINT `received_invoices_ibfk_1` FOREIGN KEY (`location_id`) REFERENCES `locatii` (`id`) ON DELETE SET NULL;

--
-- Constrângeri pentru tabele `rezervari`
--
ALTER TABLE `rezervari`
  ADD CONSTRAINT `rezervari_ibfk_1` FOREIGN KEY (`loc_id`) REFERENCES `locatii` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `rezervari_ibfk_2` FOREIGN KEY (`client_id`) REFERENCES `clienti` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `rezervari_ibfk_3` FOREIGN KEY (`firma_id`) REFERENCES `firme` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `rezervari_ibfk_4` FOREIGN KEY (`invoice_id`) REFERENCES `invoices` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `rezervari_ibfk_5` FOREIGN KEY (`created_by_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `rezervari_ibfk_6` FOREIGN KEY (`approved_by_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
